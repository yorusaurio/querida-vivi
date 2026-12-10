import { expect, test } from "@playwright/test";

test("el inicio presenta Querida Vivi y no reproduce video solo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Un cumpleaños, muchas historias." })).toBeVisible();
  const video = page.locator("video");
  await expect(page.getByText("Una explicación de Sebastián.")).toBeVisible();
  await expect(video).toHaveCount(1);
  await expect(video).toHaveJSProperty("autoplay", false);
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("link", { name: "Términos y condiciones" }).click();
  await expect(page).toHaveURL(/\/terminos/);
  await expect(page.getByRole("link", { name: "sebastian1987102@gmail.com" }).first()).toBeVisible();
});

test("las rutas privadas llevan al inicio de sesión", async ({ page }) => {
  await page.goto("/mis-mensajes");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/vivi");
  await expect(page).toHaveURL(/\/login/);
});

test("el registro muestra la validación de la contraseña", async ({ page }) => {
  await page.goto("/registro");
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Correo").fill("ana@ejemplo.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("corta");
  await page.getByLabel("Confirmar contraseña").fill("otra");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Usa al menos 8 caracteres")).toBeVisible();
});
