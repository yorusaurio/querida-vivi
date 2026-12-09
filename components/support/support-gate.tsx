import { getCurrentProfile } from "@/lib/auth/session";
import { canUseSupportDesk } from "@/lib/auth/access";
import { SupportWidget } from "@/components/support/support-widget";

export async function SupportGate() {
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active" || !canUseSupportDesk(profile.role)) return null;
  return <SupportWidget />;
}
