"use client";

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto grid max-w-lg gap-4 px-5 py-16">
      <h1 className="font-serif text-4xl">Algo no salió bien</h1>
      <p className="text-wine/70">No pudimos completar esta vista. Puedes intentarlo otra vez.</p>
      <button type="button" className="min-h-11 rounded-xl bg-deep px-4 text-ivory" onClick={() => reset()}>
        Reintentar
      </button>
    </div>
  );
}
