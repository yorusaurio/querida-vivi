export const catAvatars = [
  { id: "1", src: "/gatos/gato-01.jpg", label: "Gatito naranja" },
  { id: "2", src: "/gatos/gato-02.jpg", label: "Gatito con gafas" },
  { id: "3", src: "/gatos/gato-03.jpg", label: "Gatito negro" },
  { id: "4", src: "/gatos/gato-04.jpg", label: "Gatito blanco" },
  { id: "5", src: "/gatos/gato-05.jpg", label: "Gatito guiñando" },
  { id: "6", src: "/gatos/gato-06.jpg", label: "Gatito tricolor" },
  { id: "7", src: "/gatos/gato-07.jpg", label: "Gatito siamés" },
  { id: "8", src: "/gatos/gato-08.jpg", label: "Gatito café" },
  { id: "9", src: "/gatos/gato-09.jpg", label: "Gatito plateado" },
] as const;

export function displayName(first: string, last?: string | null) {
  return [first.trim(), (last ?? "").trim()].filter(Boolean).join(" ");
}

export function catAvatarValue(id: string) {
  return `cat:${id}`;
}

export function catAvatarSrc(avatar: string): string | null {
  const match = /^cat:([1-9])$/.exec(avatar);
  if (!match) return null;
  return catAvatars.find((cat) => cat.id === match[1])?.src ?? null;
}

export function ownAvatarPath(userId: string) {
  return `${userId}/perfil/avatar.webp`;
}

export function isStoredAvatar(userId: string, avatar: string) {
  return avatar.toLowerCase() === ownAvatarPath(userId).toLowerCase();
}
