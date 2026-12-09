/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileForm } from "@/components/profile/profile-form";

vi.mock("@/lib/actions/auth", () => ({ updateProfile: vi.fn() }));
vi.mock("@/lib/media/browser", () => ({ compressImageInBrowser: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));

afterEach(() => cleanup());

describe("foto de perfil", () => {
  it("abre subir o elegir desde el más de la foto", async () => {
    const user = userEvent.setup();
    render(<ProfileForm userId="user-1" fullName="Ana" lastName="Ruiz" avatar="" photoUrl={null} />);

    expect(screen.queryByRole("menu")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cambiar foto" }));
    expect(screen.getByRole("menuitem", { name: "Subir foto" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Elegir gatito" })).toBeTruthy();

    await user.click(screen.getByRole("menuitem", { name: "Elegir gatito" }));
    expect(screen.getByRole("button", { name: "Gatito naranja" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Subir foto" })).toBeNull();
  });
});
