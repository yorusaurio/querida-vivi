export function Notice({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "error";
  children: string;
}) {
  const styles = {
    neutral: "border-wine/10 bg-white text-wine",
    success: "border-burgundy/15 bg-white text-burgundy",
    error: "border-deep/20 bg-white text-deep",
  } as const;
  return (
    <p className={`rounded-xl border px-4 py-3 text-sm ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
