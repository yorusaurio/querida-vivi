import type { MetadataRoute } from "next";

const siteUrl = "https://querida-vivi.netlify.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/login", "/registro", "/terminos", "/recuperar-contrasena"].map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
