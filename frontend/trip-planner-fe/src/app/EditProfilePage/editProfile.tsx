import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Mail, Save, UserRound, type LucideIcon } from "lucide-react";

import MainLayout from "@/layouts/main-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProfile } from "@/api/auth.api";
import { useProfile } from "@/hooks/useProfile";

import UserAvatar from "@/components/Avatar/user-avatar";

const AVATAR_OPTIONS = [
  "initials",
  "plane",
  "compass",
  "camera",
  "mountain",
  "map",
  "backpack",
  "globe",
  "tent",
  "palmtree",
  "navigation",
];

export default function EditProfile() {
  const navigate = useNavigate();
  const { user, loading, error } = useProfile();

  // null until the field is edited, so the inputs show the saved profile until then.
  const [editedName, setName] = useState<string | null>(null);
  const [editedEmail, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [editedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const name = editedName ?? user?.name ?? "";
  const email = editedEmail ?? user?.email ?? "";
  const selectedAvatar = editedAvatar ?? user?.avatar ?? "plane";

  async function handleSave() {
    if (!name.trim() || !email.trim()) {
      setSaveError("Name and email are required.");
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        password: password || undefined,
        avatar: selectedAvatar,
      });

      navigate("/profile", {
        state: {
          success: "Profile updated successfully",
        },
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="rounded-3xl bg-brand-white/50 p-10 text-brand-ink">
          Loading profile…
        </div>
      </MainLayout>
    );
  }

  if (error || !user) {
    return (
      <MainLayout>
        <div className="rounded-3xl bg-brand-white/50 p-10 text-brand-danger">
          Unable to load your profile.
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-5xl">
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="flex items-center gap-2 text-sm font-medium text-brand-teal"
        >
          <ArrowLeft className="size-4" />
          Back to profile
        </button>

        <div className="mt-7 grid overflow-hidden rounded-[2rem] shadow-lg lg:grid-cols-[0.75fr_1.25fr]">
          <aside className="bg-brand-teal p-8 text-brand-white sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-yellow">
              Profile
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-tight">
              Edit your details
            </h1>

            <p className="mt-3 max-w-sm text-sm leading-6 text-brand-mint">
              Keep your account details current so your travel group knows who
              they are planning with.
            </p>

            {/* <div className="mt-10 grid size-24 place-items-center rounded-full bg-brand-mint text-3xl font-semibold text-brand-deep">
              {getInitials(name || user.name)}
            </div> */}
            <div className="mt-10">
              <UserAvatar
                avatar={selectedAvatar}
                  name={name}
                className="size-24 bg-brand-mint text-brand-deep"
              />
            </div>

            <p className="mt-4 font-semibold">{name || user.name}</p>
            <p className="mt-1 text-sm text-brand-mint">{email || user.email}</p>
          </aside>

          <section className="bg-brand-white p-7 sm:p-10">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
                Account details
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
                Update profile
              </h2>
              <div className="mt-8">
                <p className="mb-3 text-sm font-semibold text-brand-deep">
                  Choose an avatar
                </p>

                <div className="grid grid-cols-5 gap-3">
                  {AVATAR_OPTIONS.map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => setSelectedAvatar(avatar)}
                      className={
                        selectedAvatar === avatar
                          ? "rounded-xl border-2 border-brand-yellow p-3"
                          : "rounded-xl border border-brand-teal/10 p-3"
                      }
                    >
                      <UserAvatar
                        avatar={avatar}
                          name={name}
                        className="size-12"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            

            <div className="mt-8 space-y-6">
              <Field
                label="Name"
                icon={UserRound}
              >
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  className="h-12 rounded-xl border-brand-teal/20 bg-brand-white pl-11 text-brand-deep"
                />
              </Field>

              <Field
                label="Email"
                icon={Mail}
              >
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className="h-12 rounded-xl border-brand-teal/20 bg-brand-white pl-11 text-brand-deep"
                />
              </Field>

              <Field
                label="New password"
                description="Leave this blank to keep your current password."
                icon={KeyRound}
              >
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Enter a new password"
                  className="h-12 rounded-xl border-brand-teal/20 bg-brand-white pl-11 text-brand-deep placeholder:text-brand-ink/45"
                />
              </Field>
            </div>

            {saveError && (
              <div className="mt-6 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
                {saveError}
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-brand-teal/10 pt-6">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate("/profile")}
                className="rounded-full text-brand-teal hover:bg-brand-mint/30"
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                <Save className="size-4" />
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </section>
        </div>
      </div>
    </MainLayout>
  );
}

function Field({
  label,
  description,
  icon: Icon,
  children,
}: {
  label: string;
  description?: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-brand-deep">
        {label}
      </span>

      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-teal/60" />
        {children}
      </div>

      {description && (
        <span className="mt-2 block text-xs text-brand-ink/70">
          {description}
        </span>
      )}
    </label>
  );
}
