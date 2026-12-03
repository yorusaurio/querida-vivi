import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

const variants = {
  primary: "bg-deep text-ivory hover:bg-burgundy",
  secondary: "border border-wine/15 bg-white text-wine hover:border-raspberry/40",
  ghost: "text-wine hover:bg-wine/5",
  danger: "border border-deep/20 bg-white text-deep hover:bg-deep hover:text-ivory",
} as const;

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
