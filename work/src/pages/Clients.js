import React, { useState } from "react";

const clientStatuses = ["Active", "Prospect", "Inactive"];
const DEFAULT_AI_CALL_NUMBER = "+919216393256";

function normalizeInternationalPhone(value = "") {
  const normalized = value.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : "";
}

function Clients({  
  clients = [],
  onAddClient,
  onRemoveClient,
  onCallClient,
  messages = [],
  isSending = false,
  chatError = "",
  onAskAI,
}) {
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("Active");
  const [insightStartIndex, setInsightStartIndex] = useState(null);
  const [callingClientId, setCallingClientId] = useState(null);
  const [callFeedback, setCallFeedback] = useState(null);

  const activeCount = clients.filter((client) => client.status === "Active").length;
  const prospectCount = clients.filter((client) => client.status === "Prospect").length;
  const inactiveCount = clients.filter((client) => client.status === "Inactive").length;

  const startCall = async (targetId, number, recipient) => {
    if (!number || !onCallClient || callingClientId) return;

    setCallingClientId(targetId);
    setCallFeedback(null);
    try {
      await onCallClient(number);
      setCallFeedback({
        targetId,
        type: "success",
        message: `Aura.ai call to ${recipient} started at ${number}.`,
      });
    } catch (error) {
      setCallFeedback({
        targetId,
        type: "error",
        message: error.message || "Could not start the AI call. Please try again.",
      });
    } finally {
      setCallingClientId(null);
    }
  };

  const startClientCall = (client) => (
    startCall(client.id, normalizeInternationalPhone(client.phone), client.name)
  );

  const startMyNumberCall = () => (
    startCall("my-number", DEFAULT_AI_CALL_NUMBER, "your number")
  );

  const addClient = (event) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || !onAddClient) return;

    onAddClient({
      name: cleanName,
      company: company.trim(),
      email: email.trim(),
      phone: phone.trim(),
      status,
    });
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
    setStatus("Active");
    setIsAddingClient(false);
  };

  const askForInsights = () => {
    if (!onAskAI || isSending) return;
    setInsightStartIndex(messages.length);
    onAskAI(
      `Act as a practical client growth coach. Based only on these client totals, give me three specific, realistic ways to grow and retain my clients. Be encouraging, concise, and do not assume any industry. Total clients: ${clients.length}. Active: ${activeCount}. Prospects: ${prospectCount}. Inactive: ${inactiveCount}.`,
    );
  };

  const insightMessages = insightStartIndex === null
    ? []
    : messages.slice(insightStartIndex);

  return (
    <section className="panel-view clients-page">
      <style>{`
        .clients-page {
          width: min(100%, 1120px);
          color: #eeeaf2;
        }
        .clients-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 24px;
        }
        .clients-eyebrow {
          display: block;
          margin-bottom: 9px;
          color: #c4a8f0;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.13em;
        }
        .clients-header h1 {
          margin: 0;
          color: #f7f5f8;
          font-family: Georgia, serif;
          font-size: clamp(32px, 5vw, 46px);
          font-weight: 400;
          letter-spacing: -0.035em;
        }
        .clients-header p {
          max-width: 580px;
          margin: 9px 0 0;
          color: #a5a1ad;
          font-size: 14px;
          line-height: 1.65;
        }
        .clients-add-button,
        .clients-submit-button,
        .clients-ai-button {
          min-height: 42px;
          padding: 0 16px;
          border: 1px solid #8064a9;
          border-radius: 10px;
          background: linear-gradient(135deg, #916fbd, #735395);
          color: #fff;
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: filter 150ms ease, transform 150ms ease;
        }
        .clients-header-actions {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 9px;
        }
        .clients-my-call-button {
          min-height: 42px;
          padding: 0 15px;
          border: 1px solid #55436d;
          border-radius: 10px;
          background: #211b2a;
          color: #decaf3;
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .clients-my-call-button:hover:not(:disabled) {
          border-color: #9472ba;
          background: #2b2138;
        }
        .clients-my-call-button:disabled {
          cursor: wait;
          opacity: 0.65;
        }
        .clients-header-call-feedback {
          max-width: 390px;
          margin: 8px 0 0;
          color: #a8d7b4;
          font-size: 11px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .clients-header-call-feedback-error {
          color: #ffb8bf;
        }
        .clients-add-button:hover,
        .clients-submit-button:hover,
        .clients-ai-button:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }
        .clients-ai-button:disabled {
          cursor: wait;
          opacity: 0.65;
        }
        .clients-metrics {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 22px;
        }
        .clients-metric {
          min-width: 0;
          padding: 17px 18px;
          border: 1px solid #292832;
          border-radius: 13px;
          background: linear-gradient(150deg, #17161b, #121216);
        }
        .clients-metric-label {
          display: block;
          margin-bottom: 10px;
          color: #aaa5b1;
          font-size: 12px;
        }
        .clients-metric-value {
          display: block;
          color: #f5f2f7;
          font-size: 28px;
          font-weight: 600;
          line-height: 1;
        }
        .clients-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 0 0 12px;
        }
        .clients-toolbar h2 {
          margin: 0;
          color: #f0edf3;
          font-size: 17px;
          font-weight: 600;
        }
        .clients-list {
          display: grid;
          gap: 10px;
        }
        .clients-row {
          display: grid;
          grid-template-columns: minmax(150px, 1.25fr) minmax(135px, 1fr) minmax(120px, 1fr) auto auto auto;
          align-items: center;
          gap: 14px;
          min-width: 0;
          padding: 15px 16px;
          border: 1px solid #292832;
          border-radius: 13px;
          background: #141317;
        }
        .clients-person {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 11px;
        }
        .clients-avatar {
          display: grid;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          place-items: center;
          border: 1px solid #51416a;
          border-radius: 12px;
          background: #292137;
          color: #d3baf3;
          font-size: 14px;
          font-weight: 700;
        }
        .clients-person-copy {
          min-width: 0;
        }
        .clients-person-name,
        .clients-company,
        .clients-email {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .clients-person-name {
          color: #f2eff5;
          font-size: 13px;
          font-weight: 600;
        }
        .clients-company,
        .clients-email {
          color: #9994a0;
          font-size: 12px;
        }
        .clients-email {
          min-width: 0;
        }
        .clients-phone {
          color: #b8b2c0;
          font-size: 12px;
          text-decoration: none;
          white-space: nowrap;
        }
        .clients-phone:hover {
          color: #d3baf3;
        }
        .clients-phone-missing {
          color: #77727f;
          font-size: 11px;
        }
        .clients-call-button {
          min-height: 34px;
          padding: 0 11px;
          border: 1px solid #51416a;
          border-radius: 8px;
          background: #251e30;
          color: #d9c4f1;
          font: inherit;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }
        .clients-call-button:hover:not(:disabled) {
          border-color: #8c6bb0;
          background: #30243e;
        }
        .clients-call-button:disabled {
          cursor: not-allowed;
          opacity: 0.45;
        }
        .clients-call-feedback {
          grid-column: 1 / -1;
          margin: 0;
          color: #a8d7b4;
          font-size: 12px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .clients-call-feedback-error {
          color: #ffb8bf;
        }
        .clients-form-hint {
          grid-column: 1 / -1;
          margin: -7px 0 0;
          color: #8f8997;
          font-size: 11px;
          line-height: 1.5;
        }
        .clients-status {
          width: fit-content;
          padding: 5px 9px;
          border: 1px solid #34313a;
          border-radius: 999px;
          color: #c5c0ca;
          font-size: 11px;
          white-space: nowrap;
        }
        .clients-status-active {
          border-color: #315a40;
          background: #19271e;
          color: #a8d7b4;
        }
        .clients-status-prospect {
          border-color: #665039;
          background: #282117;
          color: #e2bd91;
        }
        .clients-remove-button {
          padding: 7px 10px;
          border: 1px solid #49414b;
          border-radius: 8px;
          background: #1b191e;
          color: #c8c0cc;
          font: inherit;
          font-size: 12px;
          cursor: pointer;
        }
        .clients-remove-button:hover {
          border-color: #86515a;
          background: #281b20;
          color: #ffc4cb;
        }
        .clients-empty {
          padding: 30px 18px;
          border: 1px dashed #3b3743;
          border-radius: 13px;
          color: #aaa5b1;
          text-align: center;
        }
        .clients-empty strong {
          display: block;
          margin-bottom: 7px;
          color: #e7e2eb;
          font-size: 14px;
        }
        .clients-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin: 0 0 20px;
          padding: 18px;
          border: 1px solid #37313f;
          border-radius: 14px;
          background: #151319;
        }
        .clients-form h2 {
          grid-column: 1 / -1;
          margin: 0;
          color: #f0edf3;
          font-size: 16px;
        }
        .clients-field {
          display: grid;
          gap: 7px;
          min-width: 0;
          color: #b7b1bf;
          font-size: 12px;
        }
        .clients-field input,
        .clients-field select {
          width: 100%;
          min-height: 40px;
          padding: 9px 11px;
          border: 1px solid #383440;
          border-radius: 8px;
          outline: 0;
          background: #100f13;
          color: #f1eef4;
          font: inherit;
          font-size: 13px;
        }
        .clients-field input:focus,
        .clients-field select:focus {
          border-color: #9874c1;
          box-shadow: 0 0 0 3px rgba(152, 116, 193, 0.15);
        }
        .clients-form-actions {
          display: flex;
          grid-column: 1 / -1;
          justify-content: flex-end;
          gap: 9px;
        }
        .clients-cancel-button {
          min-height: 42px;
          padding: 0 14px;
          border: 1px solid #3c3742;
          border-radius: 9px;
          background: #1b191f;
          color: #d2ccd8;
          font: inherit;
          font-size: 13px;
          cursor: pointer;
        }
        .clients-ai-panel {
          margin-top: 24px;
          padding: 19px;
          border: 1px solid #3a3049;
          border-radius: 15px;
          background: linear-gradient(145deg, #1b1721, #131216);
        }
        .clients-ai-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .clients-ai-header h2 {
          margin: 0 0 6px;
          color: #f2eef6;
          font-size: 16px;
        }
        .clients-ai-header p {
          margin: 0;
          color: #a7a0ad;
          font-size: 12px;
          line-height: 1.55;
        }
        .clients-ai-output {
          display: grid;
          gap: 9px;
          margin-top: 16px;
        }
        .clients-ai-message {
          padding: 11px 13px;
          border: 1px solid #393241;
          border-radius: 10px;
          color: #ded8e5;
          font-size: 13px;
          line-height: 1.65;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }
        .clients-ai-message-user {
          border-color: #51416a;
          color: #cbb9e2;
        }
        .clients-ai-error {
          margin: 14px 0 0;
          color: #ffb8bf;
          font-size: 12px;
          line-height: 1.5;
        }
        @media (max-width: 760px) {
          .clients-header {
            align-items: flex-start;
            flex-direction: column;
          }
          .clients-header-actions {
            flex-wrap: wrap;
          }
          .clients-metrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .clients-row {
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 11px;
          }
          .clients-person,
          .clients-status,
          .clients-email,
          .clients-phone {
            grid-column: 1;
          }
          .clients-call-button,
          .clients-remove-button {
            grid-column: 2;
          }
          .clients-call-button { grid-row: 1; }
          .clients-remove-button {
            grid-row: 2;
          }
          .clients-ai-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }
        @media (max-width: 480px) {
          .clients-page { padding-right: 14px; padding-left: 14px; }
          .clients-form { grid-template-columns: 1fr; padding: 14px; }
          .clients-form h2,
          .clients-form-actions { grid-column: 1; }
            .clients-form-hint { grid-column: 1; }
          .clients-metric { padding: 14px; }
          .clients-metric-value { font-size: 25px; }
          .clients-ai-panel { padding: 15px; }
        }
      `}</style>

      <header className="clients-header">
        <div>
          <span className="clients-eyebrow">YOUR BUSINESS WORKSPACE</span>
          <h1>Clients</h1>
          <p>Keep client details organized, track your relationships, and get practical AI ideas to grow your business.</p>
        </div>
        <div className="clients-header-actions">
          <button
            type="button"
            className="clients-my-call-button"
            aria-label="Call with AI to my number +91 92163 93256"
            onClick={startMyNumberCall}
            disabled={!onCallClient || callingClientId !== null}
          >
            {callingClientId === "my-number" ? "Calling..." : "Call with AI"}
          </button>
          {!isAddingClient && (
            <button
              type="button"
              className="clients-add-button"
              onClick={() => setIsAddingClient(true)}
            >
              + Add client
            </button>
          )}
        </div>
      </header>
      {callFeedback && callFeedback.targetId === "my-number" && (
        <p
          className={`clients-header-call-feedback${callFeedback.type === "error" ? " clients-header-call-feedback-error" : ""}`}
          role={callFeedback.type === "error" ? "alert" : "status"}
        >
          {callFeedback.message}
        </p>
      )}

      <section className="clients-metrics" aria-label="Client totals">
        <div className="clients-metric">
          <span className="clients-metric-label">Total clients</span>
          <strong className="clients-metric-value" data-testid="client-total">{clients.length}</strong>
        </div>
        <div className="clients-metric">
          <span className="clients-metric-label">Active</span>
          <strong className="clients-metric-value">{activeCount}</strong>
        </div>
        <div className="clients-metric">
          <span className="clients-metric-label">Prospects</span>
          <strong className="clients-metric-value">{prospectCount}</strong>
        </div>
        <div className="clients-metric">
          <span className="clients-metric-label">Inactive</span>
          <strong className="clients-metric-value">{inactiveCount}</strong>
        </div>
      </section>

      {isAddingClient && (
        <form className="clients-form" onSubmit={addClient}>
          <h2>Add a client</h2>
          <label className="clients-field">
            Client name *
            <input
              autoFocus
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Alex Morgan"
            />
          </label>
          <label className="clients-field">
            Company
            <input
              maxLength={100}
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              placeholder="Company name"
            />
          </label>
          <label className="clients-field">
            Email
            <input
              type="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="alex@example.com"
            />
          </label>
          <label className="clients-field">
            Phone number
            <input
              type="tel"
              maxLength={24}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91 98765 43210"
            />
          </label>
          <label className="clients-field">
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {clientStatuses.map((clientStatus) => (
                <option key={clientStatus} value={clientStatus}>{clientStatus}</option>
              ))}
            </select>
          </label>
          <p className="clients-form-hint">
            For AI calling, enter the number in international format, for example +91 98765 43210.
          </p>
          <div className="clients-form-actions">
            <button
              type="button"
              className="clients-cancel-button"
              onClick={() => setIsAddingClient(false)}
            >
              Cancel
            </button>
            <button type="submit" className="clients-submit-button">
              Save client
            </button>
          </div>
        </form>
      )}

      <div className="clients-toolbar">
        <h2>Client list</h2>
      </div>
      {clients.length === 0 ? (
        <div className="clients-empty">
          <strong>No clients added yet</strong>
          Add your first client to start tracking your business relationships.
        </div>
      ) : (
        <div className="clients-list" aria-label="Client list">
          {clients.map((client) => (
            <article className="clients-row" key={client.id}>
              <div className="clients-person">
                <span className="clients-avatar" aria-hidden="true">
                  {client.name.charAt(0).toUpperCase()}
                </span>
                <div className="clients-person-copy">
                  <div className="clients-person-name">{client.name}</div>
                  {client.company && <div className="clients-company">{client.company}</div>}
                </div>
              </div>
              <span className={`clients-status clients-status-${client.status.toLowerCase()}`}>
                {client.status}
              </span>
              <span className="clients-email">{client.email || "No email added"}</span>
              {client.phone ? (
                <a className="clients-phone" href={`tel:${normalizeInternationalPhone(client.phone) || client.phone}`}>
                  {client.phone}
                </a>
              ) : (
                <span className="clients-phone-missing">No phone added</span>
              )}
              {onCallClient && (
                <button
                  type="button"
                  className="clients-call-button"
                  aria-label={`Call ${client.name} with Aura.ai`}
                  onClick={() => startClientCall(client)}
                  disabled={!normalizeInternationalPhone(client.phone) || callingClientId !== null}
                  title={
                    normalizeInternationalPhone(client.phone)
                      ? "Start an AI phone call"
                      : "Add a valid international phone number to enable calling"
                  }
                >
                  {callingClientId === client.id ? "Calling..." : "Call with AI"}
                </button>
              )}
              <button
                type="button"
                className="clients-remove-button"
                aria-label={`Remove ${client.name}`}
                onClick={() => onRemoveClient && onRemoveClient(client.id)}
              >
                Remove
              </button>
              {callFeedback && callFeedback.targetId === client.id && (
                <p
                  className={`clients-call-feedback${callFeedback.type === "error" ? " clients-call-feedback-error" : ""}`}
                  role={callFeedback.type === "error" ? "alert" : "status"}
                >
                  {callFeedback.message}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <section className="clients-ai-panel" aria-labelledby="clients-ai-title">
        <div className="clients-ai-header">
          <div>
            <h2 id="clients-ai-title">AI growth insights</h2>
            <p>Get practical ideas based on your client totals. Personal client details are not sent.</p>
          </div>
          <button
            type="button"
            className="clients-ai-button"
            onClick={askForInsights}
            disabled={isSending}
          >
            {isSending ? "Thinking..." : "Get AI insights"}
          </button>
        </div>
        {insightMessages.length > 0 && (
          <div className="clients-ai-output" aria-live="polite">
            {insightMessages.map((message, index) => (
              <div
                className={`clients-ai-message clients-ai-message-${message.role}`}
                key={`${message.role}-${index}`}
              >
                {message.content}
              </div>
            ))}
          </div>
        )}
        {isSending && insightStartIndex !== null && insightMessages.length === 1 && (
          <p className="clients-ai-error" role="status">Aura.ai is preparing your insights...</p>
        )}
        {chatError && insightStartIndex !== null && (
          <p className="clients-ai-error" role="alert">{chatError}</p>
        )}
      </section>
    </section>
  );
}

export default Clients;
