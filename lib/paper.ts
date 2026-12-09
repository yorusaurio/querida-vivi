export const letterPapers = [
  { id: "ivory", label: "Marfil", swatch: "#fffdf8" },
  { id: "blush", label: "Rosa", swatch: "#ffe4ec" },
  { id: "peach", label: "Durazno", swatch: "#ffe6d4" },
  { id: "butter", label: "Mantequilla", swatch: "#fff3c4" },
  { id: "mint", label: "Menta", swatch: "#e5f6e8" },
  { id: "sky", label: "Cielo", swatch: "#e4f0fb" },
  { id: "lilac", label: "Lila", swatch: "#f3e8f8" },
] as const;

export const letterPaperIds = letterPapers.map((paper) => paper.id) as [
  (typeof letterPapers)[number]["id"],
  ...(typeof letterPapers)[number]["id"][],
];

export type LetterPaperId = (typeof letterPapers)[number]["id"];

export function letterPaperSwatch(id: string | null | undefined) {
  return letterPapers.find((paper) => paper.id === id)?.swatch ?? letterPapers[0].swatch;
}
