export function Notice({
  tone = "neutral",
  drawn = false,
  children,
}: {
  tone?: "neutral" | "success" | "error";
  drawn?: boolean;
  children: string;
}) {
  const styles = drawn
    ? {
        neutral: "rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 border-wine/70 text-wine shadow-[2px_2px_0_0_#f4c9d4]",
        success: "rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 border-burgundy/40 text-burgundy shadow-[2px_2px_0_0_#f4c9d4]",
        error: "rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 border-deep/50 text-deep shadow-[2px_2px_0_0_#f4c9d4]",
      }
    : {
        neutral: "rounded-xl border border-wine/10 text-wine",
        success: "rounded-xl border border-burgundy/15 text-burgundy",
        error: "rounded-xl border border-deep/20 text-deep",
      };
  return (
    <p className={`bg-white px-4 py-3 text-sm ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
