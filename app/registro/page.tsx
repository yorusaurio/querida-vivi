import { AuthSheet } from "@/components/auth/auth-sheet";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <AuthSheet
      title="Crear cuenta"
      lede="Tu nombre y tu apellido se pueden cambiar después desde el perfil."
      cat="/gatos/gato-01.jpg"
    >
      <RegisterForm />
    </AuthSheet>
  );
}
