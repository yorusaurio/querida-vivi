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
  createMessage: (...args: unknown[]) => createMessage(...args),
  updateMessage: vi.fn(),
  deleteMessage: vi.fn(),
  deleteAttachment: vi.fn(),
  queueVideoJob: vi.fn(),
  registerReadyAttachment: (...args: unknown[]) => registerReadyAttachment(...args),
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

    expect(await screen.findByText("una.jpg")).toBeTruthy();
    expect(screen.getByText("dos.jpg")).toBeTruthy();
    expect(createMessage).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Guardar borrador" }));

    expect(createMessage).toHaveBeenCalledTimes(1);
    expect(registerReadyAttachment).toHaveBeenCalledTimes(2);
    const ids = registerReadyAttachment.mock.calls.map((call) => (call[0] as { messageId: string }).messageId);
    expect(ids).toEqual(["11111111-1111-4111-8111-111111111111", "11111111-1111-4111-8111-111111111111"]);
  });
});
