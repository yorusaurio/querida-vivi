import { Suspense } from "react";
import { ProfileForm } from "@/components/profile/profile-form";
import { DrawnHeading, SketchPage } from "@/components/layout/sketch";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { formatDate, roleLabel } from "@/lib/format";
import { catAvatarSrc, isStoredAvatar } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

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
  let photoUrl = catAvatarSrc(profile.avatar);
  if (!photoUrl && isStoredAvatar(profile.id, profile.avatar)) {
    const supabase = await createClient();
    const signed = await supabase.storage.from("media").createSignedUrl(profile.avatar, 60 * 30);
    photoUrl = signed.data?.signedUrl ?? null;
  }
  return (
    <SketchPage width="narrow">
      <div className="mb-8 grid gap-2">
        <DrawnHeading>Tu perfil</DrawnHeading>
        <p className="text-sm text-wine/60">
          {roleLabel(profile.role)} · Cuenta desde el {formatDate(profile.createdAt)}
        </p>
        <p className="text-wine/75">{profile.email}</p>
      </div>
      <ProfileForm
        userId={profile.id}
        fullName={profile.fullName}
        lastName={profile.lastName}
        avatar={profile.avatar}
        photoUrl={photoUrl}
      />
    </SketchPage>
  );
}
