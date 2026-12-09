import { describe, expect, it } from "vitest";
import { loginSchema, messageSchema, registerSchema, supportTicketSchema } from "@/lib/validation/schemas";

describe("validación", () => {
  it("exige nombre, correo y contraseñas iguales en el registro", () => {
    const invalid = registerSchema.safeParse({
      fullName: "A",
      lastName: "L",
      email: "no-es-correo",
      password: "corta",
      confirmPassword: "otra",
    });
    expect(invalid.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: "Ana",
      lastName: "López",
      email: " Ana@Ejemplo.com ",
      password: "carta1234",
      confirmPassword: "carta1234",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.email).toBe("ana@ejemplo.com");
  });

  it("rechaza un inicio de sesión vacío", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
  });

  it("permite un mensaje sin título y rechaza estados de moderación", () => {
    expect(messageSchema.safeParse({ title: "", content: "Hola Vivi", intent: "draft" }).success).toBe(true);
    expect(messageSchema.safeParse({ title: "Hola", content: "Una carta", intent: "published" }).success).toBe(true);
    expect(messageSchema.safeParse({ content: "<script>alert(1)</script>", intent: "published" }).success).toBe(false);
    expect(messageSchema.safeParse({ title: "", content: "Hola", intent: "draft" }).data?.paper).toBe("ivory");
    expect(messageSchema.safeParse({ title: "", content: "Hola", intent: "draft", paper: "menta" }).success).toBe(false);
    expect(messageSchema.safeParse({ title: "", content: "Hola", intent: "draft", paper: "mint" }).data?.paper).toBe("mint");
    expect(supportTicketSchema.safeParse({ subject: "", category: "suggestion", content: "Una idea" }).success).toBe(true);
    expect(supportTicketSchema.safeParse({ subject: "", category: "suggestion", content: "   " }).success).toBe(false);
    expect(supportTicketSchema.safeParse({ subject: "", category: "otro", content: "Una idea" }).success).toBe(false);
  });
});
