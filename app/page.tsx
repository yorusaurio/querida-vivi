import Link from "next/link";
import type { ReactNode } from "react";
import { LetterSheet, SketchPage, SketchRule, sketchInk, sketchStamp } from "@/components/layout/sketch";
import { letterPaperSwatch } from "@/lib/paper";

const steps = [
  {
    number: "01",
    title: "Crea tu cuenta",
    text: "Solo tú entras a tus mensajes. Nadie más de los participantes puede leerlos.",
    paper: "blush",
    tilt: "-rotate-1",
    shape: "rounded-[1.2rem_1.65rem_1.15rem_1.5rem]",
  },
  {
    number: "02",
    title: "Escribe con calma",
    text: "Puede ser una carta larga, un saludo breve o un recuerdo con fotos y video.",
    paper: "butter",
    tilt: "rotate-1 sm:mt-8",
    shape: "rounded-[1.55rem_1.15rem_1.6rem_1.25rem]",
  },
  {
    number: "03",
    title: "Publícalo cuando quieras",
    text: "En cuanto lo publicas, Vivi puede leerlo. No hace falta que nadie lo apruebe antes.",
    paper: "mint",
    tilt: "-rotate-2",
    shape: "rounded-[1.25rem_1.5rem_1.15rem_1.7rem]",
  },
];

const linkClass = "text-wine underline decoration-raspberry decoration-2 underline-offset-4";

const questions: Array<{ question: string; answer: ReactNode; paper: string }> = [
  {
    question: "¿Quién puede ver mis mensajes?",
    answer: "Solo tú puedes ver y administrar tus mensajes. Los demás participantes no tienen acceso a ellos. Cuando publicas una carta, Vivi sí puede leerla.",
    paper: "blush",
  },
  {
    question: "¿Alguien tiene que aprobar mi carta?",
    answer: "No. Tú decides cuándo está lista. En cuanto la publicas, queda disponible para Vivi. Los borradores siguen siendo privados.",
    paper: "ivory",
  },
  {
    question: "¿Puedo añadir fotografías y video?",
    answer: "¡Claro! Puedes acompañar tus cartas con fotografías y un video de hasta tres minutos. La plataforma optimizará tus archivos para que puedan visualizarse correctamente.",
    paper: "butter",
  },
  {
    question: "¿Puedo crear más de un mensaje?",
    answer: "¡Por supuesto! Puedes crear tantos mensajes como quieras. Cada uno puede tener sus propias palabras, fotografías y recuerdos.",
    paper: "mint",
  },
  {
    question: "¿Puedo modificar un mensaje?",
    answer: "Sí. Puedes volver a tus mensajes y modificar su contenido cuando quieras. Vivi verá la versión actualizada.",
    paper: "peach",
  },
  {
    question: "¿Puedo guardar un borrador?",
    answer: "Sí. Puedes guardarla como borrador y continuar escribiéndola cuando tengas tiempo. Recuerda que Vivi solo podrá verla cuando la publiques.",
    paper: "sky",
  },
  {
    question: "¿Tiene que ser una carta larga?",
    answer: "Para nada. Puede ser una anécdota, un recuerdo, unas palabras de cariño o simplemente un saludo. No hay una extensión obligatoria. Lo importante es que sea algo sincero.",
    paper: "lilac",
  },
  {
    question: "¿Cómo envío una consulta, sugerencia o queja?",
    answer: "Encontrarás un pequeño botón de chat en la esquina inferior derecha. Desde allí puedes enviarme una consulta, sugerencia o queja directamente. Yo podré revisarla y responderte.",
    paper: "blush",
  },
  {
    question: "¿Cómo elimino mi cuenta?",
    answer: (
      <>
        Si deseas solicitar la eliminación de tu cuenta, puedes escribirle a Sebastián a{" "}
        <a href="mailto:sebastian1987102@gmail.com" className={linkClass}>
          sebastian1987102@gmail.com
        </a>
        . Las condiciones y el procedimiento están detallados en los{" "}
        <Link href="/terminos" className={linkClass}>
          términos y condiciones
        </Link>
        .
      </>
    ),
    paper: "ivory",
  },
  {
    question: "¿Cuándo podrá leer Vivi mi carta?",
    answer: "¡El día de su cumpleaños! Aunque publiques tu carta antes, Vivi podrá leerla recién ese día. Tendrás tiempo hasta entonces para editarla, añadir fotografías, incorporar un video o darle los últimos retoques. Queremos que cada mensaje sea una sorpresa especial para ella.",
    paper: "butter",
  },
];

const actionLink = "inline-flex min-h-11 items-center justify-center px-5 text-sm font-medium";

export default function HomePage() {
  return (
    <SketchPage>
      <div className="grid gap-12">
        <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(16rem,0.7fr)] lg:gap-8">
          <LetterSheet>
            <div className="flex items-start justify-between gap-4">
              <p className="text-sm tracking-[0.18em] text-raspberry uppercase">Para Viviana</p>
              <CatSeal src="/gatos/gato-03.jpg" />
            </div>
            <h1 className="mt-5 max-w-xl font-serif text-5xl leading-[1.05] text-wine sm:text-6xl">
              Un cumpleaños, muchas historias.
            </h1>
            <Squiggle className="mt-3 h-2 w-40 text-raspberry" />
            <p className="mt-5 max-w-xl text-lg leading-8 text-wine/75">
              Este espacio es para que puedas compartir con Vivi una historia, un recuerdo o unas palabras que quieras que conserve siempre.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/registro" className={`${actionLink} ${sketchStamp} hover:bg-burgundy`}>
                Crear una cuenta
              </Link>
              <Link href="/login" className={`${actionLink} ${sketchInk} hover:bg-[#fff3ea]`}>
                Ya tengo cuenta
              </Link>
            </div>
          </LetterSheet>
          <aside className="rounded-[1.25rem_1.6rem_1.2rem_1.5rem] border-2 border-wine bg-[#fff3c4] px-5 py-6 shadow-[5px_6px_0_0_#f4c9d4] lg:mt-16 lg:rotate-2">
            <p className="font-serif text-2xl leading-snug text-burgundy">
              Las cartas llegan directo a Vivi. Tú decides cuándo están listas.
            </p>
          </aside>
        </section>

        <section className="grid gap-5" aria-labelledby="tutorial-titulo">
          <SketchRule />
          <SectionTitle id="tutorial-titulo">Cómo participar</SectionTitle>
          <figure className="overflow-hidden rounded-[1.45rem_1.9rem_1.4rem_1.7rem] border-2 border-wine bg-[#fffdf8] shadow-[7px_8px_0_0_#f4c9d4]">
            <video
              className="aspect-video w-full bg-[#fff3ea]"
              width={1920}
              height={1080}
              controls
              playsInline
              preload="metadata"
            >
              <source src="/tutorial/como-participar.mp4" type="video/mp4" />
              Una explicación de Sebastián para dejarle un mensaje a Vivi.
            </video>
            <figcaption className="px-5 py-4 font-serif text-xl leading-snug text-wine">
              Una explicación de Sebastián.
            </figcaption>
          </figure>
        </section>

        <section className="grid gap-5 sm:grid-cols-3 sm:items-start">
          {steps.map((step) => (
            <article
              key={step.number}
              className={`grid gap-3 border-2 border-wine px-5 py-5 shadow-[5px_6px_0_0_#f4c9d4] ${step.shape} ${step.tilt}`}
              style={{ backgroundColor: letterPaperSwatch(step.paper) }}
            >
              <p className="grid size-12 place-items-center rounded-full border-2 border-dashed border-wine bg-white font-serif text-lg text-wine">
                {step.number}
              </p>
              <h3 className="font-serif text-2xl leading-tight text-wine">{step.title}</h3>
              <p className="leading-7 text-wine/70">{step.text}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-5" aria-labelledby="preguntas-titulo">
          <SketchRule />
          <SectionTitle id="preguntas-titulo">Preguntas frecuentes</SectionTitle>
          <div className="grid gap-3">
            {questions.map((item) => (
              <details
                key={item.question}
                className="group rounded-[1.15rem_1.45rem_1.1rem_1.4rem] border-2 border-wine px-5 py-4 shadow-[4px_5px_0_0_#f4c9d4]"
                style={{ backgroundColor: letterPaperSwatch(item.paper) }}
              >
                <summary className="cursor-pointer list-none font-serif text-xl leading-snug text-wine marker:content-none [&::-webkit-details-marker]:hidden">
                  <span className="flex items-start justify-between gap-4">
                    {item.question}
                    <span className="mt-1 text-raspberry transition group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl leading-7 text-wine/75">{item.answer}</p>
              </details>
            ))}
          </div>
          <Link
            href="/terminos"
            className="w-fit font-serif text-xl text-wine underline decoration-raspberry decoration-2 underline-offset-4"
          >
            Términos y condiciones
          </Link>
        </section>
      </div>
    </SketchPage>
  );
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="grid w-fit gap-2">
      <h2 id={id} className="font-serif text-3xl leading-none text-wine">
        {children}
      </h2>
      <Squiggle className="h-2 w-28 text-raspberry" />
    </div>
  );
}

function Squiggle({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 120 10" fill="none" aria-hidden="true">
      <path
        d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CatSeal({ src }: { src: string }) {
  return (
    <span className="grid size-16 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-dashed border-wine/45 bg-white p-1 shadow-[2px_3px_0_0_#f4c9d4]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="size-full rounded-full object-cover" />
    </span>
  );
}

