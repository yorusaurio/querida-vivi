"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ background: "#FFF9F5", color: "#500115", fontFamily: "sans-serif", padding: "2rem" }}>
        <h1>No pudimos cargar Querida Vivi</h1>
        <button type="button" onClick={() => reset()}>
          Intentar de nuevo
        </button>
      </body>
    </html>
  );
}
