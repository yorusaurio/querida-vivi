import Link from "next/link";
import { PersonAvatar } from "@/components/profile/person-avatar";
import { LetterSheet, SketchRule } from "@/components/layout/sketch";
import { letterPaperSwatch } from "@/lib/paper";

const envelopeShapes = [
  "rounded-[1.15rem_1.7rem_1.2rem_1.45rem]",
  "rounded-[1.55rem_1.15rem_1.6rem_1.2rem]",
  "rounded-[1.25rem_1.45rem_1.15rem_1.7rem]",
  "rounded-[1.6rem_1.2rem_1.5rem_1.15rem]",
];

const envelopeTilts = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];

export type DeskLetter = {
  id: string;
  title: string | null;
  preview: string;
  paper: string | null;
  day: string;
  authorName: string;
  authorImage: string | null;
};

export type DeskPreview = {
  images: Array<{ id: string; src: string }>;
  hasVideo: boolean;
};

export function OpenArrival({ letter, preview }: { letter: DeskLetter; preview: DeskPreview }) {
  const photos = preview.images;
  return (
    <div className="desk-arrive">
      <Link href={`/vivi/mensajes/${letter.id}`} className="block">
        <LetterSheet paper={letter.paper}>
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-1">
              <p className="text-sm tracking-[0.18em] text-raspberry uppercase">Recién llegada</p>
              <p className="text-sm text-wine/60">
                {letter.authorName}
                {letter.day ? ` · ${letter.day}` : ""}
              </p>
            </div>
            <Stamp name={letter.authorName} image={letter.authorImage} />
          </div>
          {letter.title ? <h2 className="mt-6 font-serif text-4xl leading-tight text-wine">{letter.title}</h2> : null}
          {letter.preview ? (
            <p className="mt-5 font-serif text-xl leading-9 whitespace-pre-wrap text-wine">{letter.preview}</p>
          ) : null}
          {photos.length > 0 ? <PhotoCrop images={photos} /> : null}
          {preview.hasVideo ? (
            <p className="mt-4 text-sm text-wine/60">{photos.length > 0 ? "También hay un video." : "Hay un video en esta carta."}</p>
          ) : null}
          <p className="mt-6 text-sm text-raspberry">Abrir la carta</p>
        </LetterSheet>
      </Link>
    </div>
  );
}

export function EnvelopePile({ letters, showRule }: { letters: DeskLetter[]; showRule: boolean }) {
  if (letters.length === 0) return null;
  return (
    <div className={showRule ? "mt-10 grid gap-8" : "grid gap-8"}>
      {showRule ? <SketchRule /> : <p className="font-serif text-2xl text-wine">Las que llegaron antes</p>}
      <ul className="grid gap-5 sm:grid-cols-2">
        {letters.map((letter, index) => (
          <li key={letter.id} className={index % 2 === 1 ? "sm:mt-6" : undefined}>
            <Link
              href={`/vivi/mensajes/${letter.id}`}
              className={`relative block h-40 overflow-hidden border-2 border-wine px-4 pt-3 pb-4 text-wine shadow-[5px_6px_0_0_#f4c9d4] transition-transform hover:rotate-0 ${envelopeShapes[index % envelopeShapes.length]} ${envelopeTilts[index % envelopeTilts.length]}`}
              style={{ backgroundColor: letterPaperSwatch(letter.paper) }}
            >
              <svg className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full text-wine" viewBox="0 0 200 70" preserveAspectRatio="none" aria-hidden="true">
                <path d="M1 1 L100 58 L199 1 Z" fill="currentColor" opacity="0.08" />
                <path d="M1 1 L100 58 L199 1" fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="relative flex h-full items-end justify-between gap-3">
                <span className="grid gap-1">
                  <span className="font-serif text-xl leading-tight">{letter.authorName}</span>
                  {letter.day ? <span className="text-xs text-wine/60">{letter.day}</span> : null}
                </span>
                <Stamp name={letter.authorName} image={letter.authorImage} small />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stamp({ name, image, small = false }: { name: string; image: string | null; small?: boolean }) {
  return (
    <span
      className={`grid shrink-0 -rotate-6 place-items-center rounded-full border-2 border-dashed border-wine/45 bg-white p-1 shadow-[2px_3px_0_0_#f4c9d4] ${small ? "size-12" : "size-[4.5rem]"}`}
    >
      <PersonAvatar name={name} image={image} className={`size-full ${small ? "text-xs" : "text-base"}`} />
    </span>
  );
}

function PhotoCrop({ images }: { images: Array<{ id: string; src: string }> }) {
  const count = images.length;
  const grid = count === 3 ? "grid-cols-2 grid-rows-2" : count === 2 ? "grid-cols-2" : "grid-cols-1";
  return (
    <div className={`mt-6 grid h-40 gap-1 overflow-hidden rounded-[1rem_1.2rem_0.9rem_1.15rem] border-2 border-wine/30 sm:h-48 ${grid}`}>
      {images.map((image, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image.id}
          src={image.src}
          alt=""
          className={`h-full w-full object-cover ${count === 3 && index === 0 ? "row-span-2" : ""}`}
        />
      ))}
    </div>
  );
}
