/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EnvelopePile, OpenArrival, type DeskLetter } from "@/components/vivi/message-desk";

const letter: DeskLetter = {
  id: "carta-1",
  title: "Feliz día",
  preview: "Querida Vivi, te escribí esto.",
  paper: "mint",
  day: "9 dic 2026",
  authorName: "Ana",
  authorImage: "/gatos/gato-03.jpg",
};

afterEach(() => {
  cleanup();
});

describe("escritorio de Vivi", () => {
  it("abre la carta más nueva con su papel, su sello y el recorte", () => {
    const { container } = render(
      <OpenArrival
        letter={letter}
        preview={{ images: [{ id: "foto", src: "/foto.jpg" }], hasVideo: true }}
      />,
    );

    const arrival = container.querySelector(".desk-arrive");
    expect(arrival).toBeTruthy();
    expect(container.querySelector("[style*='229, 246, 232']")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Feliz día/ }).getAttribute("href")).toBe("/vivi/mensajes/carta-1");
    expect(screen.getByText(/Ana/)).toBeTruthy();
    expect(screen.getByText("También hay un video.")).toBeTruthy();
    expect(container.querySelector("img[src='/foto.jpg']")).toBeTruthy();
    expect(container.querySelector("img[src='/gatos/gato-03.jpg']")).toBeTruthy();
  });

  it("deja el resto como sobres con nombre y día", () => {
    render(
      <EnvelopePile
        showRule
        letters={[
          letter,
          { ...letter, id: "carta-2", authorName: "Luis", paper: "blush", title: null },
        ]}
      />,
    );

    const luis = screen.getByRole("link", { name: /Luis/ });
    expect(luis.getAttribute("href")).toBe("/vivi/mensajes/carta-2");
    expect(luis.className).toContain("rotate-1");
    expect(luis.getAttribute("style")).toContain("255, 228, 236");
    expect(luis.textContent).toContain("9 dic 2026");
  });
});
