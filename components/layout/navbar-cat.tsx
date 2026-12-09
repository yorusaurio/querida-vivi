"use client";

import { useEffect, useState } from "react";

const cats = ["/gatos/gato-03.jpg", "/gatos/gato-06.jpg"];

export function NavbarCat() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % cats.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="relative size-11 overflow-hidden rounded-full">
      {cats.map((src, catIndex) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${catIndex === index ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </span>
  );
}
