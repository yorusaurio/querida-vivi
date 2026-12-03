import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Usa al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga")
  .regex(/[A-Za-zÁÉÍÓÚáéíóúÑñÜü]/, "Incluye al menos una letra")
  .regex(/[0-9]/, "Incluye al menos un número");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "El correo es demasiado largo")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Escribe un correo válido");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Escribe tu nombre")
  .max(80, "El nombre es demasiado largo")
  .regex(/^[^<>]+$/, "El nombre contiene caracteres no permitidos");

export const registerSchema = z
  .object({
    fullName: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirma la contraseña"),
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Las contraseñas no coinciden",
      });
    }
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Escribe tu contraseña").max(72),
  next: z.string().optional(),
});

export const recoverySchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirma la contraseña"),
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Las contraseñas no coinciden",
      });
    }
  });

export const profileSchema = z.object({
  fullName: nameSchema,
});

export const messageSchema = z.object({
  title: z.string().trim().max(160, "El título es demasiado largo"),
  content: z
    .string()
    .max(20000, "El mensaje es demasiado largo")
    .refine((value) => !/<\s*\/?\s*script/i.test(value), "El texto contiene contenido no permitido"),
  intent: z.enum(["draft", "published"]),
});

export const reportSchema = z.object({
  messageId: z.uuid("El mensaje no es válido"),
  reason: z.string().trim().min(3, "Indica un motivo").max(80),
  description: z.string().trim().max(2000, "La descripción es demasiado larga"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type MessageInput = z.infer<typeof messageSchema>;

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
