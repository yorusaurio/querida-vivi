import { Suspense } from "react";
import { ProfileForm } from "@/components/auth/account-forms";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { formatDate, roleLabel } from "@/lib/format";

export const metadata = { title: "Perfil" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const profile = await requireUser();
  return (
    <PageShell width="narrow">
      <div className="mb-8 grid gap-2">
        <h1 className="font-serif text-4xl">Tu perfil</h1>
        <p className="text-sm text-wine/60">
          {roleLabel(profile.role)} · Cuenta desde el {formatDate(profile.createdAt)}
        </p>
        <p className="text-wine/75">{profile.email}</p>
      </div>
      <ProfileForm fullName={profile.fullName} />
    </PageShell>
  );
}
