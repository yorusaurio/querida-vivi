import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/mis-mensajes", "/vivi", "/admin", "/perfil", "/cuenta-suspendida"],
    },
    sitemap: "https://querida-vivi.netlify.app/sitemap.xml",
  };
}
