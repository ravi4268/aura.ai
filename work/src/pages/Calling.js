import React, { useState, useEffect, useRef } from "react";

function Calling() {
  const [phoneNumber, setPhoneNumber] = useState("+91 92163 93256");
  const [promptText, setPromptText] = useState("");
  const [isCalling, setIsCalling] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [callStatus, setCallStatus] = useState(
    "Curious by nature. Ready when you are."
  );
  const [messages, setMessages] = useState([]);
  const [callSeconds, setCallSeconds] = useState(0);

  // Optional: Yahan apni Gemini API key daalne par Aura.ai har topic par live AI jawab degi
  const GEMINI_API_KEY = "";

  const recognitionRef = useRef(null);
  const isCallingRef = useRef(false);
  const chatEndRef = useRef(null);

  // Auto-scroll chat history
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Call Timer
  useEffect(() => {
    let timer;
    if (isCalling) {
      timer = setInterval(() => {
        setCallSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setCallSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isCalling]);

  // Format timer (00:00)
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const remSecs = (secs % 60).toString().padStart(2, "0");
    return `${mins}:${remSecs}`;
  };

  // Aura.ai Voice Output (Text-to-Speech)
  const speakAsAura = (text, onComplete) => {
    if (!("speechSynthesis" in window)) {
      if (onComplete) onComplete();
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1.02;
    utterance.pitch = 1.05;

    setCallStatus("Aura.ai is speaking...");

    utterance.onend = () => {
      if (isCallingRef.current) {
        setCallStatus("Listening to you...");
        if (onComplete) onComplete();
      } else {
        setCallStatus("Curious by nature. Ready when you are.");
      }
    };

    utterance.onerror = () => {
      if (isCallingRef.current && onComplete) onComplete();
    };

    window.speechSynthesis.speak(utterance);
  };

  // Smart AI Brain (Har sawal ka jawab dene ke liye)
  const fetchAIResponse = async (userQuery) => {
    setIsThinking(true);
    setCallStatus("Aura.ai is thinking...");

    // 1. Agar API key di gayi hai to live Gemini AI se jawab layega
    if (GEMINI_API_KEY) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are Aura.ai, a warm, smart, helpful voice & chat assistant for India. Reply naturally in the same language the user asks (Hindi/Hinglish/English). Keep answers clear, accurate, and conversational (under 3-4 sentences if spoken). User asked: ${userQuery}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        const data = await res.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ||
          "Maaf kijiye, abhi network mein thodi dikkat hai. Dobara poochiye.";
        setIsThinking(false);
        return aiText.replace(/\*/g, "");
      } catch (err) {
        setIsThinking(false);
      }
    }

    // 2. Built-in Smart AI Knowledge Engine (Bina API Key ke bhi har sawal ka jawab)
    await new Promise((r) => setTimeout(r, 600));
    setIsThinking(false);

    const q = userQuery.toLowerCase().trim();

    // Greetings
    if (/^(hi|hello|hey|namaste|namaskar|kaise ho|kya haal)/.test(q)) {
      return "Namaste! Main Aura AI hoon. Main bilkul badhiya hoon, bataiye aaj main aapki kya madad kar sakti hoon?";
    }
    // Time & Date
    if (q.includes("time") || q.includes("samay") || q.includes("kitne baje")) {
      const now = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `Abhi samay ho raha hai ${now}.`;
    }
    if (q.includes("date") || q.includes("tarikh") || q.includes("aaj kya din")) {
      const today = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      return `Aaj ${today} hai.`;
    }
    // Math calculation check (e.g., "25 + 45" or "12 * 8")
    const mathMatch = q.match(/(\d+)\s*([\+\-\*\/])\s*(\d+)/);
    if (mathMatch) {
      const a = parseFloat(mathMatch[1]);
      const op = mathMatch[2];
      const b = parseFloat(mathMatch[3]);
      let ans = 0;
      if (op === "+") ans = a + b;
      if (op === "-") ans = a - b;
      if (op === "*") ans = a * b;
      if (op === "/") ans = b !== 0 ? (a / b).toFixed(2) : "undefined";
      return `${a} ${op} ${b} ka jawab ${ans} hota hai.`;
    }
    // Capital / GK / Coding / Writing / Planning
    if (q.includes("india") && (q.includes("capital") || q.includes("rajdhani"))) {
      return "Bharat ki rajdhani New Delhi hai.";
    }
    if (q.includes("rajasthan") && (q.includes("capital") || q.includes("rajdhani"))) {
      return "Rajasthan ki rajdhani Jaipur hai, jise Pink City bhi kaha jata hai.";
    }
    if (q.includes("react") || q.includes("javascript") || q.includes("code")) {
      return "React ek popular JavaScript library hai jisse fast aur interactive user interfaces banaye jaate hain. Aapko React mein kis component ya logic mein help chahiye?";
    }
    if (q.includes("plan") || q.includes("trip") || q.includes("schedule")) {
      return "Ek badhiya plan banane ke liye sabse pehle apna goal aur time decide karein. Bataiye aap koi trip plan kar rahe hain ya apna daily schedule?";
    }
    if (q.includes("inspiration") || q.includes("idea") || q.includes("motivat")) {
      return "Naye ideas ke liye chhote steps se shuruat karein—ek problem chuniye jo rozana log face karte hain aur uska simple solution banaiye. Kis field mein ideas chahiye aapko?";
    }
    if (q.includes("learn") || q.includes("seekh") || q.includes("study")) {
      return "Roz sirf 30 minute focused practice se aap koi bhi nayi skill—jaise AI tools, English speaking, ya coding—aasaani se seekh sakte hain. Aaj aap kya seekhna chahenge?";
    }
    if (q.includes("write") || q.includes("email") || q.includes("letter") || q.includes("caption")) {
      return "Zaroor! Bataiye aapko kiske liye likhna hai—professional email, Instagram caption, ya koi message? Main abhi draft kar deti hoon.";
    }
    if (q.includes("number") || q.includes("call")) {
      return `Aapka number ${phoneNumber} active hai. Aap mujhse direct baat kar sakte hain ya neeche apna sawal type kar sakte hain.`;
    }
    if (q.includes("bye") || q.includes("band") || q.includes("cut")) {
      return "Theek hai, baat karke achha laga! Aapka din shubh rahe.";
    }

    // General Intelligent Fallback for any other question
    return `Aapne "${userQuery}" ke baare mein poocha hai. Is par kaam karne ke liye sabse pehle iske main points ko samajhna zaroori hai. Agar aap thoda aur detail batayein ki aapko isme exact kya jaanna hai, to main aapko step-by-step poora jawab de sakti hoon.`;
  };

  // Handle User Input (Voice or Text)
  const processUserMessage = async (text, shouldSpeak = true) => {
    if (!text.trim()) return;

    setMessages((prev) => [...prev, { sender: "user", text }]);
    const reply = await fetchAIResponse(text);
    setMessages((prev) => [...prev, { sender: "ai", text: reply }]);

    const isEnding =
      text.toLowerCase().includes("bye") || text.toLowerCase().includes("cut");

    if (shouldSpeak || isCallingRef.current) {
      speakAsAura(reply, () => {
        if (isEnding) {
          endCall();
        } else if (isCallingRef.current) {
          startListening();
        }
      });
    } else {
      setCallStatus("Curious by nature. Ready when you are.");
    }
  };

  // Start Listening via Microphone
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setCallStatus("Mic not supported in this browser. Type below to ask.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setCallStatus("Listening to you...");
      };

      recognition.onresult = (event) => {
        const spokenText = event.results[0][0].transcript;
        processUserMessage(spokenText, true);
      };

      recognition.onerror = () => {
        if (isCallingRef.current) {
          setCallStatus("Awaaz clear nahi aayi, dobara boliye...");
          setTimeout(() => {
            if (isCallingRef.current) startListening();
          }, 1200);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.error(e);
    }
  };

  // Start Call Handler
  const startCall = (customTopic = "") => {
    setIsCalling(true);
    isCallingRef.current = true;
    setCallStatus(`Connecting to ${phoneNumber}...`);

    setTimeout(() => {
      if (!isCallingRef.current) return;
      const greeting = customTopic
        ? `Namaste! Main Aura AI hoon. Aapne "${customTopic}" chuna hai. Bataiye isme main aapki kya madad karoon?`
        : `Namaste! Main Aura AI baat kar rahi hoon. Aapka number ${phoneNumber} connect ho gaya hai. Boliye, aap kya jaanna chahte hain?`;

      setMessages((prev) => [...prev, { sender: "ai", text: greeting }]);
      speakAsAura(greeting, () => {
        if (isCallingRef.current) startListening();
      });
    }, 900);
  };

  // End Call Handler
  const endCall = () => {
    setIsCalling(false);
    isCallingRef.current = false;
    window.speechSynthesis.cancel();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setCallStatus("Call ended. Curious by nature. Ready when you are.");
  };

  // Handle Text Submit inside Box
  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    const currentInput = promptText;
    setPromptText("");
    processUserMessage(currentInput, isCalling);
  };

  // Handle Enter key inside textarea
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleTextSubmit(e);
    }
  };

  return (
    <div className="aura-page">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap');
          
          * {
            box-sizing: border-box;
          }

          .aura-page {
            min-height: 100vh;
            background-color: #0b0b0e;
            color: #f4f4f5;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            padding: 48px 20px;
            display: flex;
            justify-content: center;
          }

          .aura-container {
            width: 100%;
            max-width: 880px;
          }

          .aura-hero-title {
            font-family: 'Instrument Serif', Georgia, serif;
            font-size: clamp(2.8rem, 6.5vw, 4.8rem);
            font-weight: 400;
            line-height: 1.02;
            margin: 0 0 18px 0;
            letter-spacing: -0.02em;
            color: #ffffff;
          }

          .aura-italic-purple {
            font-style: italic;
            color: #b794f4;
          }

          .aura-subtitle {
            color: #a1a1aa;
            font-size: 15px;
            line-height: 1.6;
            margin: 0 0 32px 0;
          }

          .aura-input-card {
            background-color: #131318;
            border: 1px solid #26262e;
            border-radius: 16px;
            padding: 16px 20px;
            margin-bottom: 34px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
          }

          .aura-number-bar {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 12px;
            padding-bottom: 10px;
            border-bottom: 1px dashed #26262e;
          }

          .aura-number-input {
            background-color: #1c1c24;
            border: 1px solid #353542;
            border-radius: 8px;
            color: #e9d8fd;
            padding: 6px 12px;
            font-size: 13.5px;
            font-weight: 600;
            outline: none;
            width: 170px;
            max-width: 100%;
          }

          .aura-textarea {
            width: 100%;
            background-color: transparent;
            border: none;
            color: #f4f4f5;
            font-size: 15px;
            resize: none;
            outline: none;
            font-family: inherit;
            line-height: 1.5;
          }

          .aura-divider {
            height: 1px;
            background-color: #24242c;
            margin: 12px 0;
          }

          .aura-input-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
          }

          .aura-call-btn {
            background: linear-gradient(135deg, #9333ea, #7c3aed);
            color: #ffffff;
            border: none;
            border-radius: 10px;
            padding: 9px 16px;
            font-size: 13.5px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 7px;
            box-shadow: 0 0 18px rgba(147, 51, 234, 0.45);
            transition: transform 0.15s ease, box-shadow 0.15s ease;
          }

          .aura-call-btn:hover {
            transform: translateY(-1px);
            box-shadow: 0 0 24px rgba(147, 51, 234, 0.65);
          }

          .aura-arrow-btn {
            background-color: #22222a;
            color: #d4d4d8;
            border: 1px solid #32323e;
            border-radius: 10px;
            width: 36px;
            height: 36px;
            font-size: 16px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .aura-arrow-btn:hover {
            background-color: #2e2e38;
            color: #ffffff;
          }

          .aura-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 14px;
          }

          .aura-card {
            background-color: #111115;
            border: 1px solid #23232b;
            border-radius: 14px;
            padding: 16px 18px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .aura-card:hover {
            border-color: #4c3b78;
            background-color: #17171e;
            transform: translateY(-2px);
          }

          .aura-chat-box {
            max-height: 280px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin-bottom: 18px;
            padding: 14px;
            background-color: #111116;
            border: 1px solid #272732;
            border-radius: 14px;
          }

          @keyframes pulseRing {
            0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(168, 130, 255, 0.6); }
            70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(168, 130, 255, 0); }
            100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(168, 130, 255, 0); }
          }

          .aura-pulse {
            animation: pulseRing 1.8s infinite;
          }

          /* Mobile & Tablet Responsive Breakpoints */
          @media (max-width: 680px) {
            .aura-page {
              padding: 28px 14px;
            }
            .aura-grid {
              grid-template-columns: 1fr;
            }
            .aura-input-card {
              padding: 14px;
            }
            .aura-input-footer {
              flex-direction: column;
              align-items: stretch;
            }
            .aura-actions-right {
              justify-content: flex-end;
              width: 100%;
            }
          }
        `}
      </style>

      <div className="aura-container">
        {/* Top Hero Heading matching Screenshot */}
        <h1 className="aura-hero-title">
          A little help can <br />
          go a <span className="aura-italic-purple">long way.</span>
        </h1>

        <p className="aura-subtitle">
          Think it through, make something new, or just get unstuck.
          <br />
          Start wherever you are — talk directly with <strong>Aura.ai</strong>.
        </p>

        {/* Active Calling Banner */}
        {isCalling && (
          <div style={styles.activeCallCard}>
            <div style={styles.callHeader}>
              <div style={styles.callerInfo}>
                <div className="aura-pulse" style={styles.avatarCircle}>
                  ✦
                </div>
                <div>
                  <div style={styles.callerName}>Aura.ai Voice Assistant</div>
                  <div style={styles.callerNumber}>
                    Connected: {phoneNumber} • {formatTime(callSeconds)}
                  </div>
                </div>
              </div>
              <button onClick={endCall} style={styles.endCallBtn}>
                End Call
              </button>
            </div>
          </div>
        )}

        {/* AI Conversation History (Shows all Q&A clearly) */}
        {messages.length > 0 && (
          <div className="aura-chat-box">
            <div style={styles.chatTopBar}>
              <span style={{ fontSize: "12px", color: "#a1a1aa" }}>
                Aura.ai Conversation
              </span>
              <button
                onClick={() => setMessages([])}
                style={styles.clearChatBtn}
              >
                Clear
              </button>
            </div>

            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={
                  msg.sender === "user" ? styles.userBubble : styles.aiBubble
                }
              >
                <span
                  style={{
                    color: msg.sender === "user" ? "#4ade80" : "#c084fc",
                    fontWeight: 600,
                    marginRight: "6px",
                  }}
                >
                  {msg.sender === "user" ? "You:" : "Aura.ai:"}
                </span>
                {msg.text}
              </div>
            ))}
            {isThinking && (
              <div style={styles.aiBubble}>
                <span style={{ color: "#c084fc", fontWeight: 600 }}>
                  Aura.ai:{" "}
                </span>
                Soch rahi hoon...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}

        {/* Main Input & Call Box matching Screenshot */}
        <form onSubmit={handleTextSubmit} className="aura-input-card">
          {/* Phone Number Bar inside top of box */}
          <div className="aura-number-bar">
            <span style={{ fontSize: "13px", color: "#a1a1aa" }}>
              Calling Number:
            </span>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="aura-number-input"
              placeholder="+91 92163 93256"
            />
          </div>

          <textarea
            rows={2}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything or click Call Aura.ai to talk..."
            className="aura-textarea"
          />

          <div className="aura-divider" />

          <div className="aura-input-footer">
            <div style={styles.statusRow}>
              <span
                style={{
                  ...styles.greenDot,
                  backgroundColor: isCalling ? "#a855f7" : "#22c55e",
                }}
              />
              <span style={{ fontSize: "13px", color: "#a1a1aa" }}>
                {callStatus}
              </span>
            </div>

            <div
              className="aura-actions-right"
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              {!isCalling ? (
                <button
                  type="button"
                  onClick={() => startCall()}
                  className="aura-call-btn"
                  title="Start Voice Call with Aura.ai"
                >
                  📞 Call Aura.ai
                </button>
              ) : (
                <button
                  type="button"
                  onClick={endCall}
                  style={styles.iconBtnActive}
                  title="Disconnect Call"
                >
                  🎙️ Live Call
                </button>
              )}

              <button type="submit" className="aura-arrow-btn" title="Send">
                ↑
              </button>
            </div>
          </div>
        </form>

        {/* Bottom Section: Not sure where to start? */}
        <div style={styles.sectionHeader}>
          <span>Not sure where to start?</span>
          <span style={{ color: "#b794f4", fontSize: "16px" }}>✳</span>
        </div>

        <div className="aura-grid">
          {/* Card 1 */}
          <div
            className="aura-card"
            onClick={() =>
              processUserMessage("Mujhe aaj ke liye ek achha plan suggest karo", isCalling)
            }
          >
            <div style={styles.cardLeft}>
              <div
                style={{
                  ...styles.iconBox,
                  backgroundColor: "#231d33",
                  color: "#b794f4",
                }}
              >
                📅
              </div>
              <div>
                <div style={styles.cardTitle}>Plan something</div>
                <div style={styles.cardDesc}>Make a day worth remembering</div>
              </div>
            </div>
            <span style={styles.cardArrow}>↗</span>
          </div>

          {/* Card 2 */}
          <div
            className="aura-card"
            onClick={() =>
              processUserMessage("Mujhe kuch naye creative ideas aur inspiration do", isCalling)
            }
          >
            <div style={styles.cardLeft}>
              <div
                style={{
                  ...styles.iconBox,
                  backgroundColor: "#2b201a",
                  color: "#f6ad55",
                }}
              >
                💡
              </div>
              <div>
                <div style={styles.cardTitle}>Find inspiration</div>
                <div style={styles.cardDesc}>Fresh ideas for whatever's next</div>
              </div>
            </div>
            <span style={styles.cardArrow}>↗</span>
          </div>

          {/* Card 3 */}
          <div
            className="aura-card"
            onClick={() =>
              processUserMessage("Mujhe aaj kuch naya aur useful seekhna hai", isCalling)
            }
          >
            <div style={styles.cardLeft}>
              <div
                style={{
                  ...styles.iconBox,
                  backgroundColor: "#182822",
                  color: "#68d391",
                }}
              >
                📖
              </div>
              <div>
                <div style={styles.cardTitle}>Learn something</div>
                <div style={styles.cardDesc}>Curiosity looks good on you</div>
              </div>
            </div>
            <span style={styles.cardArrow}>↗</span>
          </div>

          {/* Card 4 */}
          <div
            className="aura-card"
            onClick={() =>
              processUserMessage("Mujhe ek professional message likhne mein help karo", isCalling)
            }
          >
            <div style={styles.cardLeft}>
              <div
                style={{
                  ...styles.iconBox,
                  backgroundColor: "#1b2433",
                  color: "#63b3ed",
                }}
              >
                ✍️
              </div>
              <div>
                <div style={styles.cardTitle}>Write it out</div>
                <div style={styles.cardDesc}>Find just the right words</div>
              </div>
            </div>
            <span style={styles.cardArrow}>↗</span>
          </div>
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          Made for the moments in between.{" "}
          <span style={{ color: "#b794f4" }}>✳</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  activeCallCard: {
    backgroundColor: "#171422",
    border: "1px solid #6b46c1",
    borderRadius: "14px",
    padding: "14px 18px",
    marginBottom: "16px",
  },
  callHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
  },
  callerInfo: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  avatarCircle: {
    width: "38px",
    height: "38px",
    borderRadius: "50%",
    backgroundColor: "#7c3aed",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
  },
  callerName: {
    fontWeight: 600,
    fontSize: "14.5px",
    color: "#fff",
  },
  callerNumber: {
    fontSize: "12px",
    color: "#c4b5fd",
  },
  endCallBtn: {
    backgroundColor: "#dc2626",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "8px 14px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },
  chatTopBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #22222a",
    paddingBottom: "6px",
  },
  clearChatBtn: {
    background: "transparent",
    border: "none",
    color: "#71717a",
    fontSize: "12px",
    cursor: "pointer",
  },
  userBubble: {
    fontSize: "13.5px",
    color: "#f4f4f5",
    backgroundColor: "#191922",
    padding: "10px 12px",
    borderRadius: "10px",
    lineHeight: 1.5,
  },
  aiBubble: {
    fontSize: "13.5px",
    color: "#e4e4e7",
    backgroundColor: "#171424",
    border: "1px solid #2e244d",
    padding: "10px 12px",
    borderRadius: "10px",
    lineHeight: 1.5,
  },
  statusRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  greenDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    display: "inline-block",
  },
  iconBtnActive: {
    backgroundColor: "#2e1065",
    color: "#d8b4fe",
    border: "1px solid #7c3aed",
    borderRadius: "10px",
    padding: "8px 14px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: "13.5px",
    color: "#a1a1aa",
    marginBottom: "14px",
  },
  cardLeft: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },
  iconBox: {
    width: "40px",
    height: "40px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    flexShrink: 0,
  },
  cardTitle: {
    fontSize: "14.5px",
    fontWeight: 600,
    color: "#f4f4f5",
    marginBottom: "3px",
  },
  cardDesc: {
    fontSize: "12.5px",
    color: "#71717a",
  },
  cardArrow: {
    color: "#71717a",
    fontSize: "15px",
  },
  footer: {
    textAlign: "center",
    marginTop: "42px",
    fontSize: "13px",
    color: "#71717a",
  },
};

export default Calling;