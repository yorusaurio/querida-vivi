import { expect, test } from "@playwright/test";

test("el inicio presenta Querida Vivi y no reproduce video solo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Un cumpleaños, muchas historias." })).toBeVisible();
  await expect(page.getByText("Próximamente, una pequeña explicación de Sebastián")).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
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
