/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SupportWidget } from "@/components/support/support-widget";

const { createSupportTicket, loadOwnSupport, loadOwnSupportThread, replyToSupportTicket } = vi.hoisted(() => ({
  createSupportTicket: vi.fn(async () => ({
    ok: true as const,
    message: "Muchas gracias por enviar el mensaje.",
    ticketId: "ticket-1",
  })),
  loadOwnSupport: vi.fn(async () => ({
    ok: true as const,
    tickets: [
      {
        id: "ticket-1",
        subject: "Una idea",
        category: "suggestion" as const,
        status: "open" as const,
        createdAt: "2026-12-09T12:00:00.000Z",
        updatedAt: "2026-12-09T12:00:00.000Z",
      },
    ],
  })),
  loadOwnSupportThread: vi.fn(async () => ({
    ok: true as const,
    ticket: {
      id: "ticket-1",
      subject: "Una idea",
      category: "suggestion" as const,
      status: "in_progress" as const,
      createdAt: "2026-12-09T12:00:00.000Z",
      updatedAt: "2026-12-09T12:00:00.000Z",
      messages: [
        { id: "m1", authorRole: "participant" as const, content: "Una idea", createdAt: "2026-12-09T12:00:00.000Z" },
        { id: "m2", authorRole: "admin" as const, content: "Lo estamos viendo.", createdAt: "2026-12-09T13:00:00.000Z" },
      ],
    },
  })),
  replyToSupportTicket: vi.fn(async () => ({ ok: true as const, message: "Mensaje enviado." })),
}));

vi.mock("@/lib/actions/tickets", () => ({
  createSupportTicket,
  loadOwnSupport,
  loadOwnSupportThread,
  replyToSupportTicket,
}));

afterEach(() => {
  cleanup();
  createSupportTicket.mockClear();
  replyToSupportTicket.mockClear();
});

describe("buzón del participante", () => {
  it("abre el panel, envía un mensaje y muestra la confirmación", async () => {
    const user = userEvent.setup();
    render(<SupportWidget />);

    await user.click(screen.getByRole("button", { name: "Sugerencias y consultas" }));
    const dialog = screen.getByRole("dialog", { name: /sugerencia o algo que contarnos/i });
    expect(dialog.className).toContain("max-sm:inset-x-3");
    expect(dialog.className).toContain("max-sm:bottom-3");

    await user.type(screen.getByLabelText("Mensaje"), "El video no carga");
    await user.selectOptions(screen.getByLabelText("Categoría"), "technical");
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(createSupportTicket).toHaveBeenCalledWith({
      subject: "",
      category: "technical",
      content: "El video no carga",
    });
    expect(await screen.findByText("Muchas gracias por enviar el mensaje.")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Sugerencias y consultas" }, { timeout: 2500 })).toBeTruthy();
  });

  it("deja añadir un seguimiento al ticket propio", async () => {
    const user = userEvent.setup();
    render(<SupportWidget />);
    await user.click(screen.getByRole("button", { name: "Sugerencias y consultas" }));
    await user.click(await screen.findByRole("button", { name: /Una idea/ }));
    expect(await screen.findByText("Estamos revisando tu mensaje.")).toBeTruthy();
    expect(screen.getByText("Tu mensaje")).toBeTruthy();
    expect(screen.getByText("Respuesta")).toBeTruthy();
    expect(screen.getByText("Lo estamos viendo.")).toBeTruthy();
    await user.type(screen.getByLabelText("Si quieres agregar algo más"), "Sigue igual");
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));
    expect(replyToSupportTicket).toHaveBeenCalledWith({ ticketId: "ticket-1", content: "Sigue igual" });
  });
});
