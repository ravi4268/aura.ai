import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

let loggedIn;

beforeEach(() => {
  loggedIn = false;
  jest.spyOn(window, "alert").mockImplementation(() => {});
  global.fetch = jest.fn((url, options = {}) => {
    if (url === "/api/auth/session") {
      return Promise.resolve({
        ok: loggedIn,
        status: loggedIn ? 200 : 401,
        json: () => Promise.resolve({ user: { name: "Sanidhya" } }),
      });
    }

    if (url === "/api/auth/login") {
      const { password } = JSON.parse(options.body);
      if (password !== "test-password") {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({ error: "Incorrect password. Please try again." }),
        });
      }
      loggedIn = true;
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ user: { name: "Sanidhya" } }),
      });
    }

    if (url === "/api/auth/logout") {
      loggedIn = false;
      return Promise.resolve({ ok: true, status: 204 });
    }

    if (url === "/api/chat") {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ reply: "Hello! How can I help?" }),
      });
    }

    if (url === "/api/call/start") {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ callId: "request-test", status: "initiated", to: "+919876543210" }),
      });
    }

    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
});

async function signIn() {
  fireEvent.change(await screen.findByLabelText("Password"), {
    target: { value: "test-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByText(/a little help can/i);
}

test("shows the named login screen and signs in to the responsive AI landing screen", async () => {
  render(<App />);

  expect(await screen.findByRole("heading", { name: /welcome back, sanidhya/i })).toBeInTheDocument();
  await signIn();
  expect(screen.getByRole("heading", { name: /a little help can/i })).toBeInTheDocument();
  expect(document.querySelector(".app-shell")).toHaveClass("app-shell-landing");
  expect(screen.getByRole("complementary")).toBeInTheDocument();
  expect(screen.getByRole("banner")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /new chat/i })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/auth/login",
    expect.objectContaining({ method: "POST", credentials: "same-origin" }),
  );
});

test("the sidebar can be opened and closed from the topbar", async () => {
  render(<App />);
  await signIn();

  const sidebar = screen.getByRole("complementary");
  expect(sidebar).toHaveClass("closed");

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  expect(sidebar).toHaveClass("open");

  const closeButton = screen.getByRole("button", { name: "Close sidebar" });
  expect(closeButton).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(closeButton);
  expect(sidebar).toHaveClass("closed");

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  expect(sidebar).toHaveClass("open");
});

test("the Calling screen sends questions to AI and starts a phone call", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  fireEvent.click(screen.getByRole("button", { name: "Calling" }));

  fireEvent.change(screen.getByRole("textbox", { name: "Ask Aura.ai" }), {
    target: { value: "What is the capital of India?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));

  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/chat",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        messages: [{ role: "user", content: "What is the capital of India?" }],
      }),
    }),
  );

  fireEvent.click(screen.getByRole("button", { name: /call aura\.ai/i }));
  expect(await screen.findByText(/call started to \+919876543210/i)).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/call/start",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ to: "+919216393256" }),
    }),
  );
});

test("AI tools are available from the dashboard and start a focused AI chat", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "AI Tools" }));
  expect(screen.getByRole("heading", { name: "AI Tools" })).toBeInTheDocument();
  expect(screen.getByText("ready to use")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /Writing assistant/ }));

  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/chat",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        messages: [{ role: "user", content: "Help me write something great" }],
      }),
    }),
  );
});

test("projects open ready without an AI request and chat with project context on submit", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "Projects" }));
  expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
  expect(screen.getByText("3 projects")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", {
    name: "Open project Weekend getaway planner",
  }));

  expect(screen.getByText(/your project is ready/i)).toBeInTheDocument();
  expect(screen.getByText(/help me plan a perfect weekend/i)).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: /message ai/i })).toHaveAttribute(
    "placeholder",
    "Ask AI about this project...",
  );
  expect(global.fetch.mock.calls.filter(([url]) => url === "/api/chat")).toHaveLength(0);

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Make a two-day itinerary" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));

  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Weekend getaway planner" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Projects" })).toHaveClass("active");
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/chat",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        messages: [{
          role: "user",
          content: "Project: Weekend getaway planner\nA little inspiration for your next escape.\n\nMake a two-day itinerary",
        }],
      }),
    }),
  );

  fireEvent.click(screen.getByRole("button", { name: /all projects/i }));
  expect(screen.getByText("3 projects")).toBeInTheDocument();
});

test("project AI errors can be retried without leaving the project", async () => {
  render(<App />);
  await signIn();
  fireEvent.click(screen.getByRole("button", { name: "Projects" }));
  fireEvent.click(screen.getByRole("button", { name: "Open project Weekend getaway planner" }));

  global.fetch
    .mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: () => Promise.resolve({ error: "AI is not configured. Add GEMINI_API_KEY to the server environment." }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ reply: "Here is a two-day plan." }),
    });

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Plan the weekend" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/add gemini_api_key/i);

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Here is a two-day plan.")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Weekend getaway planner" })).toBeInTheDocument();
});

test("the browser voice call captures audio without native speech recognition and stops capture on mute/end", async () => {
  const originalMediaRecorder = window.MediaRecorder;
  const originalAudioContext = window.AudioContext;
  const originalUtterance = window.SpeechSynthesisUtterance;
  const originalSpeechSynthesis = window.speechSynthesis;
  const originalMediaDevices = navigator.mediaDevices;
  const audioTrack = { enabled: true, stop: jest.fn() };
  const stream = { getAudioTracks: () => [audioTrack], getTracks: () => [audioTrack] };
  class MockMediaRecorder {
    static isTypeSupported = jest.fn(() => true);

    constructor() {
      this.state = "inactive";
      this.mimeType = "audio/webm";
    }

    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      if (this.onstop) this.onstop();
    }
  }
  class MockAudioContext {
    createAnalyser() {
      return { fftSize: 2048, getByteTimeDomainData: (samples) => samples.fill(128) };
    }
    createMediaStreamSource() { return { connect: jest.fn() }; }
    close = jest.fn(() => Promise.resolve());
  }
  class MockSpeechSynthesisUtterance {
    constructor(text) {
      this.text = text;
    }
  }
  const speechSynthesis = { cancel: jest.fn(), speak: jest.fn() };
  window.MediaRecorder = MockMediaRecorder;
  window.AudioContext = MockAudioContext;
  window.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  window.speechSynthesis = speechSynthesis;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: jest.fn().mockResolvedValue(stream) },
  });
  const { unmount } = render(<App />);

  try {
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: /start browser voice call with ai/i }));
    expect(await screen.findByRole("dialog", { name: /live voice conversation/i })).toBeInTheDocument();
    await screen.findByText("Listening");
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(global.fetch).not.toHaveBeenCalledWith("/api/call/start", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: /mute microphone/i }));
    expect(audioTrack.enabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /unmute microphone/i }));
    expect(audioTrack.enabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /end live call/i }));
    expect(audioTrack.stop).toHaveBeenCalledTimes(1);
    expect(speechSynthesis.cancel).toHaveBeenCalled();
  } finally {
    unmount();
    if (originalMediaRecorder === undefined) delete window.MediaRecorder;
    else window.MediaRecorder = originalMediaRecorder;
    if (originalAudioContext === undefined) delete window.AudioContext;
    else window.AudioContext = originalAudioContext;
    if (originalUtterance === undefined) delete window.SpeechSynthesisUtterance;
    else window.SpeechSynthesisUtterance = originalUtterance;
    if (originalSpeechSynthesis === undefined) delete window.speechSynthesis;
    else window.speechSynthesis = originalSpeechSynthesis;
    if (originalMediaDevices === undefined) delete navigator.mediaDevices;
    else Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: originalMediaDevices });
  }
});

test("the browser voice call recognizes and answers Hi without Gemini audio transcription", async () => {
  const originalSpeechRecognition = window.SpeechRecognition;
  const originalWebkitSpeechRecognition = window.webkitSpeechRecognition;
  const originalUtterance = window.SpeechSynthesisUtterance;
  const originalSpeechSynthesis = window.speechSynthesis;
  let recognition;
  class MockSpeechRecognition {
    constructor() {
      recognition = this;
    }

    start() {}
    stop() {}
  }
  class MockSpeechSynthesisUtterance {
    constructor(text) {
      this.text = text;
    }
  }
  const speechSynthesis = { cancel: jest.fn(), speak: jest.fn() };
  window.SpeechRecognition = MockSpeechRecognition;
  window.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  window.speechSynthesis = speechSynthesis;
  const { unmount } = render(<App />);

  try {
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: /start browser voice call with ai/i }));
    await screen.findByText("Listening");
    act(() => {
      const finalResult = [{ transcript: "hi" }];
      finalResult.isFinal = true;
      recognition.onresult({
        resultIndex: 0,
        results: [finalResult],
      });
    });

    await screen.findByText("AI speaking");
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/chat",
      expect.objectContaining({
        body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }),
      }),
    );
    expect(global.fetch).not.toHaveBeenCalledWith("/api/voice/transcribe", expect.anything());
    expect(speechSynthesis.speak).toHaveBeenCalledWith(expect.objectContaining({ text: "Hello! How can I help?" }));
    fireEvent.click(screen.getByRole("button", { name: /end live call/i }));
  } finally {
    unmount();
    if (originalSpeechRecognition === undefined) delete window.SpeechRecognition;
    else window.SpeechRecognition = originalSpeechRecognition;
    if (originalWebkitSpeechRecognition === undefined) delete window.webkitSpeechRecognition;
    else window.webkitSpeechRecognition = originalWebkitSpeechRecognition;
    if (originalUtterance === undefined) delete window.SpeechSynthesisUtterance;
    else window.SpeechSynthesisUtterance = originalUtterance;
    if (originalSpeechSynthesis === undefined) delete window.speechSynthesis;
    else window.speechSynthesis = originalSpeechSynthesis;
  }
});

test("replies to Hi and includes earlier turns in follow-up requests", async () => {
  render(<App />);
  await signIn();

  global.fetch
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ reply: "Hi!" }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ reply: "I can help with that." }),
    });

  const prompt = screen.getByRole("textbox", { name: /message ai/i });
  fireEvent.change(prompt, { target: { value: "hi" } });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(await screen.findByText("Hi!")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Can you help me?" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(await screen.findByText("I can help with that.")).toBeInTheDocument();

  expect(global.fetch).toHaveBeenLastCalledWith(
    "/api/chat",
    expect.objectContaining({
      body: JSON.stringify({
        messages: [
          { role: "user", content: "hi" },
          { role: "assistant", content: "Hi!" },
          { role: "user", content: "Can you help me?" },
        ],
      }),
    }),
  );
  expect(screen.getByText("hi", { selector: ".message-row-user p" })).toBeInTheDocument();
  expect(screen.getByText("Hi!")).toBeInTheDocument();
});

test("keeps every conversation message visible while limiting AI context to the latest 20 messages", async () => {
  render(<App />);
  await signIn();

  for (let turn = 1; turn <= 11; turn += 1) {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ reply: `AI reply ${turn}` }),
    });

    fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
      target: { value: `User message ${turn}` },
    });
    await waitFor(() => expect(screen.getByRole("button", { name: /send message/i })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText(`AI reply ${turn}`)).toBeInTheDocument();
  }

  expect(document.querySelectorAll(".message-row-user p")).toHaveLength(11);
  expect(document.querySelectorAll(".message-row-assistant p")).toHaveLength(11);
  expect(screen.getByText("User message 1", { selector: ".message-row-user p" })).toBeInTheDocument();

  const chatRequests = global.fetch.mock.calls.filter(([url]) => url === "/api/chat");
  const lastRequest = chatRequests[chatRequests.length - 1];
  const { messages: requestMessages } = JSON.parse(lastRequest[1].body);
  expect(requestMessages).toHaveLength(20);
  expect(requestMessages[requestMessages.length - 1]).toEqual({ role: "user", content: "User message 11" });
}, 20000);

test("New chat shows the full welcome screen and starts a fresh AI conversation", async () => {
  render(<App />);
  await signIn();

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "First conversation" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /open sidebar/i }));
  fireEvent.click(screen.getByRole("button", { name: /new chat/i }));

  expect(screen.getByRole("heading", { name: /a little help can/i })).toBeInTheDocument();
  expect(document.querySelector(".app-shell")).toHaveClass("app-shell-landing");
  expect(screen.queryByText("First conversation")).not.toBeInTheDocument();

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Hi" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(screen.getByText("Hi", { selector: ".message-row-user p" })).toBeInTheDocument();
});

test("shows backend login errors without opening the dashboard", async () => {
  render(<App />);

  fireEvent.change(await screen.findByLabelText("Password"), {
    target: { value: "wrong-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/incorrect password/i);
  expect(screen.queryByText(/a little help can/i)).not.toBeInTheDocument();
});

test("login password can be shown and hidden without changing its value", async () => {
  render(<App />);
  const password = await screen.findByLabelText("Password");

  expect(password).toHaveAttribute("type", "password");
  fireEvent.change(password, { target: { value: "1234" } });
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));

  expect(password).toHaveAttribute("type", "text");
  expect(password).toHaveValue("1234");
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(password).toHaveAttribute("type", "password");
  expect(password).toHaveValue("1234");
});

test("suggestions fill the prompt and the AI replies to submitted messages", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: /plan something/i }));
  const prompt = screen.getByRole("textbox", { name: /message ai/i });
  expect(prompt).toHaveValue("Help me plan a perfect weekend");

  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  expect(screen.getByText("Help me plan a perfect weekend", { selector: ".message-row-user p" })).toBeInTheDocument();
  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/chat",
    expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({
        messages: [{ role: "user", content: "Help me plan a perfect weekend" }],
      }),
    }),
  );
});

test("AI request errors are shown in the conversation", async () => {
  render(<App />);
  await signIn();
  global.fetch.mockResolvedValueOnce({
    ok: false,
    status: 503,
    json: () => Promise.resolve({ error: "AI is not configured. Add GEMINI_API_KEY to the server environment." }),
  });

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Hi" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/add gemini_api_key/i);
});

test("keeps sent messages and allows continuing after an AI rate limit", async () => {
  render(<App />);
  await signIn();
  global.fetch
    .mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: () => Promise.resolve({ error: "The AI service is receiving requests too quickly. Wait a moment, then try again." }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ reply: "Hello! How can I help?" }),
    });

  const prompt = screen.getByRole("textbox", { name: /message ai/i });
  fireEvent.change(prompt, { target: { value: "Hi" } });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/receiving requests too quickly/i);
  expect(screen.getByText("Hi", { selector: ".message-row-user p" })).toBeInTheDocument();

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Can you help me?" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));

  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  expect(screen.getByText("Hi", { selector: ".message-row-user p" })).toBeInTheDocument();
  expect(screen.getByText("Can you help me?", { selector: ".message-row-user p" })).toBeInTheDocument();
});

test("outdated backend shows a clear restart message instead of Not found", async () => {
  render(<App />);
  await signIn();
  global.fetch.mockResolvedValueOnce({
    ok: false,
    status: 404,
    json: () => Promise.resolve({ error: "Not found" }),
  });

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "hi" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/restart the auraai backend/i);
  expect(screen.queryByText("Not found")).not.toBeInTheDocument();
});

test("logging out ends the session and returns to the login screen", async () => {
  render(<App />);
  await signIn();

  fireEvent.change(screen.getByRole("textbox", { name: /message ai/i }), {
    target: { value: "Hi" },
  });
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
  await screen.findByText("Hello! How can I help?");
  fireEvent.click(screen.getByRole("button", { name: /log out/i }));
  expect(await screen.findByRole("heading", { name: /welcome back, sanidhya/i })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/auth/logout",
    expect.objectContaining({ method: "POST" }),
  );
});

test("Explore AI tools and Library projects open the corresponding chat", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: /explore ai/i }));
  expect(screen.getByRole("heading", { name: "Explore AI" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /writing assistant/i }));
  expect(screen.getByRole("textbox", { name: /message ai/i })).toHaveValue("Help me write something great");

  fireEvent.click(screen.getByRole("button", { name: /library/i }));
  expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: /open project/i })[0]);
  expect(screen.getByText("Help me plan a perfect weekend")).toBeInTheDocument();
  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
});

test("selecting a plan accepts a demo OTP without sending SMS", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: /make more with ai/i }));
  expect(screen.getByRole("heading", { name: "Choose your plan" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose Pro" }));
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "9876543210" } });
  expect(window.alert).toHaveBeenCalledWith(expect.stringMatching(/your demo otp is \d{6}\. no sms was sent/i));
  const generatedOtp = window.alert.mock.calls[0][0].match(/\d{6}/)[0];
  fireEvent.change(screen.getByLabelText("6-digit OTP"), { target: { value: generatedOtp } });
  fireEvent.click(screen.getByRole("button", { name: "Continue with Pro" }));

  expect(await screen.findByRole("status")).toHaveTextContent(/no payment or sms was processed/i);
  expect(screen.getByText("Pro plan")).toBeInTheDocument();
});

test("rejects an OTP that does not match the generated demo code", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: /make more with ai/i }));
  fireEvent.click(screen.getByRole("button", { name: "Choose Basic" }));
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "9876543210" } });
  fireEvent.change(screen.getByLabelText("6-digit OTP"), { target: { value: "000000" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue with Basic" }));

  expect(screen.getByRole("alert")).toHaveTextContent(/otp does not match/i);
});

test("Clients page manages client totals and requests private-by-default AI insights", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  fireEvent.click(screen.getByRole("button", { name: "Clients" }));
  expect(screen.getByRole("heading", { name: "Clients" })).toBeInTheDocument();
  expect(screen.getByTestId("client-total")).toHaveTextContent("0");

  fireEvent.click(screen.getByRole("button", { name: /add client/i }));
  fireEvent.change(screen.getByPlaceholderText("e.g. Alex Morgan"), {
    target: { value: "Alex Morgan" },
  });
  fireEvent.change(screen.getByPlaceholderText("alex@example.com"), {
    target: { value: "alex@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "Prospect" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save client" }));
  expect(screen.getByTestId("client-total")).toHaveTextContent("1");

  fireEvent.click(screen.getByRole("button", { name: "Get AI insights" }));
  expect(await screen.findByText("Hello! How can I help?")).toBeInTheDocument();
  const chatCall = global.fetch.mock.calls.find(([url]) => url === "/api/chat");
  expect(chatCall).toBeDefined();
  const requestedContent = JSON.parse(chatCall[1].body).messages[0].content;
  expect(requestedContent).toContain("Total clients: 1");
  expect(requestedContent).toContain("Prospects: 1");
  expect(requestedContent).not.toContain("Alex Morgan");
  expect(requestedContent).not.toContain("alex@example.com");

  fireEvent.click(screen.getByRole("button", { name: "Remove Alex Morgan" }));
  expect(screen.getByTestId("client-total")).toHaveTextContent("0");
});

test("Clients page starts a Telnyx AI call to a saved client phone number", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  fireEvent.click(screen.getByRole("button", { name: "Clients" }));
  fireEvent.click(screen.getByRole("button", { name: /add client/i }));
  fireEvent.change(screen.getByPlaceholderText("e.g. Alex Morgan"), {
    target: { value: "Alex Morgan" },
  });
  fireEvent.change(screen.getByPlaceholderText("+91 98765 43210"), {
    target: { value: "+91 (98765) 43210" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save client" }));
  fireEvent.click(screen.getByRole("button", { name: "Call Alex Morgan with Aura.ai" }));

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Aura.ai call to Alex Morgan started at +919876543210.",
  );
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/call/start",
    expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({ to: "+919876543210" }),
    }),
  );
});

test("Clients header Call with AI button immediately calls the user's number", async () => {
  render(<App />);
  await signIn();

  fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
  fireEvent.click(screen.getByRole("button", { name: "Clients" }));
  fireEvent.click(screen.getByRole("button", {
    name: "Call with AI to my number +91 92163 93256",
  }));

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Aura.ai call to your number started at +919216393256.",
  );
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/call/start",
    expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({ to: "+919216393256" }),
    }),
  );
});
