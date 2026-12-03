import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Crea tu cuenta",
    text: "Solo tú entras a tus mensajes. Nadie más de los participantes puede leerlos.",
  },
  {
    number: "02",
    title: "Escribe con calma",
    text: "Puede ser una carta larga, un saludo breve o un recuerdo con fotos y video.",
  },
  {
    number: "03",
    title: "Publícalo cuando quieras",
    text: "En cuanto lo publicas, Vivi puede leerlo. No hace falta que nadie lo apruebe antes.",
  },
];

export default function HomePage() {

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-16 px-5 py-14 sm:px-8 sm:py-20">
      <section className="grid gap-8 md:grid-cols-[1.3fr_0.7fr] md:items-end">
        <div className="grid gap-5">
          <p className="text-sm tracking-[0.18em] text-raspberry uppercase">Para Viviana</p>
          <h1 className="max-w-xl font-serif text-5xl leading-tight text-wine sm:text-6xl">
            Un cumpleaños, muchas historias.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-wine/75">
            Este espacio es para que puedas compartir con Vivi una historia, un recuerdo o unas palabras que quieras que conserve siempre.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/registro"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-deep px-5 text-sm font-medium text-ivory"
            >
              Crear una cuenta
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-wine/15 px-5 text-sm font-medium text-wine"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
        <div className="border-t border-wine/15 pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <p className="font-serif text-2xl leading-snug text-burgundy">
            Las cartas llegan directo a Vivi. Tú decides cuándo están listas.
          </p>
        </div>
      </section>

      <section className="grid gap-4" aria-labelledby="tutorial-titulo">
        <div className="flex items-end justify-between gap-4">
          <h2 id="tutorial-titulo" className="font-serif text-3xl text-wine">
            Cómo participar
          </h2>
        </div>
        <div className="grid aspect-video place-items-center rounded-2xl border border-dashed border-wine/20 bg-white/60 px-6 text-center">
          <div className="grid max-w-md gap-2">
            <p className="font-serif text-2xl text-wine">Próximamente, una pequeña explicación de Sebastián</p>
            <p className="text-sm leading-6 text-wine/65">
              Aquí irá el video con los pasos para dejarle un mensaje a Vivi.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-8 sm:grid-cols-3">
        {steps.map((step) => (
          <article key={step.number} className="grid gap-3 border-t border-wine/15 pt-4">
            <p className="text-sm text-raspberry">{step.number}</p>
            <h3 className="font-serif text-2xl text-wine">{step.title}</h3>
            <p className="leading-7 text-wine/70">{step.text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
