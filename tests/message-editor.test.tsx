/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MessageEditor } from "@/components/messages/message-editor";

const { createMessage, registerReadyAttachment } = vi.hoisted(() => ({
  createMessage: vi.fn(async () => ({ ok: true as const, id: "11111111-1111-4111-8111-111111111111" })),
  registerReadyAttachment: vi.fn(async () => ({ ok: true as const, id: "att" })),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/actions/messages", () => ({
  createMessage,
  updateMessage: vi.fn(),
  deleteMessage: vi.fn(),
  deleteAttachment: vi.fn(),
  queueVideoJob: vi.fn(),
  registerReadyAttachment,
  retryVideoJob: vi.fn(),
}));

vi.mock("@/lib/media/browser", () => ({
  compressImageInBrowser: vi.fn(async (file: File) => ({
    file: new File(["img"], file.name, { type: "image/jpeg" }),
    originalSize: file.size,
    finalSize: 400,
  })),
  readVideoDuration: vi.fn(),
  transcodeVideoInBrowser: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        upload: vi.fn(async () => ({ error: null })),
      }),
    },
  }),
}));

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  createMessage.mockClear();
  registerReadyAttachment.mockClear();
});

describe("editor de mensajes", () => {
  it("no crea un mensaje por cada fotografía y las guarda juntas al pulsar el botón", async () => {
    const user = userEvent.setup();
    render(<MessageEditor userId="user-1" message={null} attachments={[]} />);

    const first = new File(["a"], "una.jpg", { type: "image/jpeg" });
    const second = new File(["b"], "dos.jpg", { type: "image/jpeg" });
    await user.upload(screen.getByLabelText("Añadir fotografías"), [first, second]);

    expect(await screen.findByRole("button", { name: "Ver una.jpg" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver dos.jpg" })).toBeTruthy();
    expect(createMessage).not.toHaveBeenCalled();

    await user.dblClick(screen.getByRole("button", { name: "Ver una.jpg" }));
    expect(screen.getByRole("dialog", { name: "una.jpg" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Guardar borrador" }));

    expect(createMessage).toHaveBeenCalledTimes(1);
    expect(registerReadyAttachment).toHaveBeenCalledTimes(2);
    const calls = registerReadyAttachment.mock.calls as unknown as Array<[{ messageId: string }]>;
    const ids = calls.map((call) => call[0].messageId);
    expect(ids).toEqual(["11111111-1111-4111-8111-111111111111", "11111111-1111-4111-8111-111111111111"]);
  });

  it("guarda el color elegido de la carta", async () => {
    const user = userEvent.setup();
    const view = render(<MessageEditor userId="user-1" message={null} attachments={[]} />);

    expect(screen.getByRole("radio", { name: "Marfil" }).getAttribute("aria-checked")).toBe("true");
    await user.click(screen.getByRole("radio", { name: "Menta" }));
    expect(screen.getByRole("radio", { name: "Menta" }).getAttribute("aria-checked")).toBe("true");
    expect((view.container.firstElementChild as HTMLElement).style.backgroundColor).toBe("rgb(229, 246, 232)");

    await user.type(screen.getByLabelText("Mensaje"), "Hola");
    await user.click(screen.getByRole("button", { name: "Guardar borrador" }));

    expect(createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ paper: "mint", content: "Hola", intent: "draft" }),
    );
  });

  it("muestra la carga y confirma el envío a Vivi", async () => {
    let release: (value: { ok: true; id: string }) => void = () => undefined;
    createMessage.mockImplementationOnce(
      () => new Promise((resolve) => {
        release = resolve;
      }),
    );
    const user = userEvent.setup();
    render(<MessageEditor userId="user-1" message={null} attachments={[]} />);

    await user.type(screen.getByLabelText("Mensaje"), "Hola, Vivi");
    await user.click(screen.getByRole("button", { name: "Publicar para Vivi" }));

    expect(await screen.findByText("Enviando tu mensaje")).toBeTruthy();
    release({ ok: true, id: "11111111-1111-4111-8111-111111111111" });
    expect(await screen.findByText("Mensaje enviado correctamente")).toBeTruthy();
    expect(screen.getByText("Te avisaremos cuando Vivi lo haya revisado.")).toBeTruthy();
  });
});
