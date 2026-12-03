const messages: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "El correo o la contraseña no coinciden."],
  [/email not confirmed/i, "Confirma tu correo antes de entrar. Revisa tu bandeja de entrada."],
  [/user already registered/i, "Ya existe una cuenta con ese correo. Puedes iniciar sesión o recuperar la contraseña."],
  [/password should be at least/i, "La contraseña no cumple los requisitos."],
  [/signup is disabled/i, "El registro está desactivado en este momento."],
  [/over_request_rate_limit|too many requests/i, "Has hecho demasiados intentos. Espera un momento e inténtalo otra vez."],
  [/network|fetch failed|failed to fetch/i, "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo."],
];

export function mapAuthError(raw: string) {
  for (const [pattern, message] of messages) {
    if (pattern.test(raw)) return message;
  }
  return "No pudimos completar la acción. Inténtalo de nuevo.";
}

export function mapDatabaseError(raw: string) {
  const known = [
    "No puedes cambiar el autor del mensaje",
    "No puedes ocultar este mensaje",
    "Este mensaje fue ocultado y solo el administrador puede restaurarlo",
    "Escribe un mensaje antes de publicarlo",
    "Añade texto o un archivo listo antes de publicar",
    "No puedes modificar el rol ni el estado de la cuenta",
    "Tu sesión no permite añadir archivos",
    "Tipo de archivo no permitido",
    "Formato de imagen no permitido",
    "El video debe quedar en MP4",
    "Ruta de archivo no válida",
    "No encontramos ese mensaje en tu cuenta",
    "No encontramos el archivo subido",
    "El archivo preparado supera el tamaño permitido",
    "Este mensaje ya tiene el máximo de 10 fotografías",
    "Este mensaje ya tiene un video",
    "Tu video es demasiado largo. Puedes recortarlo o seleccionar una versión más corta.",
    "No encontramos el video o supera el tamaño de entrada",
    "No hay un procesamiento fallido para reintentar",
    "No autorizado",
    "No puedes suspender tu propia cuenta",
    "Debe quedar al menos un administrador activo",
    "No encontramos a esa persona",
    "No puedes quitarte el rol de administrador",
    "Ya existe una cuenta de Vivi",
    "Metadatos no permitidos",
  ];
  const match = known.find((item) => raw.includes(item));
  if (match) return match.endsWith(".") ? match : `${match}.`;
  if (/duplicate key/i.test(raw) && /vivi/i.test(raw)) {
    return "Ya existe una cuenta de Vivi.";
  }
  return "No pudimos completar la acción. Inténtalo de nuevo.";
}
