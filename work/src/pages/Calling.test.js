import { fireEvent, render, screen } from "@testing-library/react";
import Calling from "./Calling";

test("shows the full conversation and sends the next question to the shared AI chat", () => {
  const onSendPrompt = jest.fn();
  render(
    <Calling
      messages={[
        { role: "user", content: "What is React.js?" },
        { role: "assistant", content: "React is a JavaScript UI library." },
      ]}
      onSendPrompt={onSendPrompt}
    />,
  );

  expect(screen.getByText("What is React.js?")).toBeInTheDocument();
  expect(screen.getByText("React is a JavaScript UI library.")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("textbox", { name: "Ask Aura.ai" }), {
    target: { value: "Create a resume for me" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));

  expect(onSendPrompt).toHaveBeenCalledWith("Create a resume for me");
});

test("shows the thinking state and reports chat errors accessibly", () => {
  render(
    <Calling
      messages={[{ role: "user", content: "What is cybersecurity?" }]}
      isSending
      chatError="The AI could not answer right now. Please try again."
      onSendPrompt={jest.fn()}
    />,
  );

  expect(screen.getAllByText("Aura.ai is thinking...")).toHaveLength(2);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "The AI could not answer right now. Please try again.",
  );
  expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
});
