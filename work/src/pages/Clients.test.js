import React, { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Clients from "./Clients";

function ClientsHarness({ onAskAI = jest.fn() }) {
  const [clients, setClients] = useState([]);
  return (
    <Clients
      clients={clients}
      onAddClient={(client) =>
        setClients((current) => [...current, { ...client, id: `client-${current.length}` }])
      }
      onRemoveClient={(clientId) =>
        setClients((current) => current.filter((client) => client.id !== clientId))
      }
      onAskAI={onAskAI}
    />
  );
}

test("adds and removes clients while updating total and status counts", () => {
  render(<ClientsHarness />);

  expect(screen.getByTestId("client-total")).toHaveTextContent("0");
  fireEvent.click(screen.getByRole("button", { name: /add client/i }));
  fireEvent.change(screen.getByPlaceholderText("e.g. Alex Morgan"), {
    target: { value: "Alex Morgan" },
  });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "Prospect" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save client" }));

  expect(screen.getByTestId("client-total")).toHaveTextContent("1");
  expect(screen.getByText("Alex Morgan")).toBeInTheDocument();
  expect(screen.getByText("Prospect")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Remove Alex Morgan" }));
  expect(screen.getByTestId("client-total")).toHaveTextContent("0");
  expect(screen.getByText("No clients added yet")).toBeInTheDocument();
});

test("requests AI growth ideas using aggregate client counts, not personal details", () => {
  const onAskAI = jest.fn();
  const clients = [
    { id: "one", name: "Private Client", email: "private@example.com", status: "Active" },
    { id: "two", name: "Lead", email: "", status: "Prospect" },
  ];
  const { rerender } = render(<Clients clients={clients} onAskAI={onAskAI} />);

  fireEvent.click(screen.getByRole("button", { name: "Get AI insights" }));

  expect(onAskAI).toHaveBeenCalledTimes(1);
  const insightPrompt = onAskAI.mock.calls[0][0];
  expect(insightPrompt).toContain("Total clients: 2");
  expect(insightPrompt).toContain("Active: 1");
  expect(insightPrompt).toContain("Prospects: 1");
  expect(insightPrompt).not.toContain("Private Client");
  expect(insightPrompt).not.toContain("private@example.com");

  rerender(
    <Clients
      clients={clients}
      messages={[
        { role: "user", content: insightPrompt },
        { role: "assistant", content: "Try a referral offer for happy clients." },
      ]}
      onAskAI={onAskAI}
    />,
  );
  expect(screen.getByText("Try a referral offer for happy clients.")).toBeInTheDocument();
  expect(within(screen.getByLabelText("Client totals")).getByTestId("client-total"))
    .toHaveTextContent("2");
});

test("starts an AI phone call only for a valid international client number", async () => {
  const onCallClient = jest.fn().mockResolvedValue({ callId: "call-123" });
  const clients = [
    { id: "valid", name: "Alex Morgan", phone: "+91 (98765) 43210", status: "Active" },
    { id: "invalid", name: "Jamie Lee", phone: "555-0100", status: "Prospect" },
  ];
  render(<Clients clients={clients} onCallClient={onCallClient} />);

  expect(screen.getByRole("button", { name: "Call Jamie Lee with Aura.ai" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Call Alex Morgan with Aura.ai" }));

  await waitFor(() => {
    expect(onCallClient).toHaveBeenCalledWith("+919876543210");
  });
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Aura.ai call to Alex Morgan started at +919876543210.",
  );
});

test("the header Call with AI button calls the user's saved default number", async () => {
  const onCallClient = jest.fn().mockResolvedValue({ callId: "personal-call" });
  render(<Clients onCallClient={onCallClient} />);

  fireEvent.click(screen.getByRole("button", {
    name: "Call with AI to my number +91 92163 93256",
  }));

  await waitFor(() => {
    expect(onCallClient).toHaveBeenCalledWith("+919216393256");
  });
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Aura.ai call to your number started at +919216393256.",
  );
});
