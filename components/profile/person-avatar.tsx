import { cx } from "@/lib/cx";

export function PersonAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image?: string | null;
  className?: string;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className={cx("rounded-full object-cover", className)} />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cx("grid place-items-center rounded-full bg-wine/10 font-serif text-wine", className)}
    >
      {initials || "?"}
    </span>
  );
}
