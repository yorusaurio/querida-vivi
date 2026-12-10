import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Querida Vivi",
    short_name: "Querida Vivi",
    description: "Un espacio privado para compartir historias, recuerdos y palabras con Vivi.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff3ea",
    theme_color: "#500115",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
