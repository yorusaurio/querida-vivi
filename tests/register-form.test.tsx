/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "@/components/auth/register-form";

vi.mock("@/lib/actions/auth", () => ({
  signUp: vi.fn(() => new Promise(() => undefined)),
}));

afterEach(() => cleanup());

describe("registro", () => {
  it("muestra una pantalla de carga mientras se crea la cuenta", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("Apellido"), "Ruiz");
    await user.type(screen.getByLabelText("Correo"), "ana@ejemplo.com");
    await user.type(screen.getByLabelText("Contraseña"), "carta123");
    await user.type(screen.getByLabelText("Confirmar contraseña"), "carta123");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.getByText("Creando tu cuenta")).toBeTruthy();
    expect(screen.getByText("Estamos guardando tus datos. No cierres esta página.")).toBeTruthy();
  });
});
