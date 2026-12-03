import { useState } from "react";

import {
  ArrowLeft,
  KeyRound,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import MainLayout from "@/layouts/main-layout";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { deleteAccount } from "@/api/auth.api";
import { useProfile } from "@/hooks/useProfile";

export default function AccountSettings() {
  const navigate = useNavigate();

  const { user, loading, error } = useProfile();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteAccount();
      // Full reload so nothing from the deleted account stays in memory
      window.location.href = "/login";
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete your account."
      );
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div
          className="
            rounded-3xl
            bg-brand-white/50
            p-10
            text-brand-ink
          "
        >
          Loading account settings…
        </div>
      </MainLayout>
    );
  }

  if (error || !user) {
    return (
      <MainLayout>
        <div
          className="
            rounded-3xl
            bg-brand-white/50
            p-10
            text-brand-danger
          "
        >
          Unable to load account settings.
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div
        className="
          mx-auto
          w-full
          max-w-5xl
        "
      >
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="
            flex
            items-center
            gap-2
            text-sm
            font-medium
            text-brand-teal
          "
        >
          <ArrowLeft className="size-4" />
          Back to profile
        </button>

        <div className="mt-7">
          <p
            className="
              text-sm
              font-semibold
              uppercase
              tracking-[0.16em]
              text-brand-teal
            "
          >
            Your account
          </p>

          <h1
            className="
              mt-2
              text-4xl
              font-semibold
              tracking-tight
              text-brand-deep
            "
          >
            Account settings
          </h1>

          <p
            className="
              mt-2
              text-base
              text-brand-ink
            "
          >
            Manage your account information and security.
          </p>
        </div>

        <div
          className="
            mt-8
            grid
            gap-5
          "
        >
          {/* EMAIL */}
          <section
            className="
              rounded-3xl
              bg-brand-white
              p-6
              shadow-sm
            "
          >
            <div
              className="
                flex
                items-start
                gap-4
              "
            >
              <div
                className="
                  grid
                  size-12
                  shrink-0
                  place-items-center
                  rounded-2xl
                  bg-brand-mint
                  text-brand-deep
                "
              >
                <Mail className="size-5" />
              </div>

              <div
                className="
                  min-w-0
                  flex-1
                "
              >
                <p
                  className="
                    text-sm
                    font-medium
                    text-brand-ink
                  "
                >
                  Email address
                </p>

                <p
                  className="
                    mt-1
                    break-all
                    text-lg
                    font-semibold
                    text-brand-deep
                  "
                >
                  {user.email}
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => navigate("/profile/edit")}
                className="
                  rounded-full
                  border-brand-teal/20
                  text-brand-teal
                "
              >
                <Pencil className="size-4" />
                Edit
              </Button>
            </div>
          </section>

          {/* PASSWORD */}
          <section
            className="
              rounded-3xl
              bg-brand-white
              p-6
              shadow-sm
            "
          >
            <div
              className="
                flex
                items-start
                gap-4
              "
            >
              <div
                className="
                  grid
                  size-12
                  shrink-0
                  place-items-center
                  rounded-2xl
                  bg-brand-mint
                  text-brand-deep
                "
              >
                <KeyRound className="size-5" />
              </div>

              <div className="flex-1">
                <p
                  className="
                    text-lg
                    font-semibold
                    text-brand-deep
                  "
                >
                  Password
                </p>

                <p
                  className="
                    mt-1
                    text-sm
                    text-brand-ink
                  "
                >
                  Change your password through Edit Profile.
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => navigate("/profile/edit")}
                className="
                  rounded-full
                  border-brand-teal/20
                  text-brand-teal
                "
              >
                Change
              </Button>
            </div>
          </section>

          {/* SECURITY */}
          <section
            className="
              rounded-3xl
              bg-brand-teal
              p-6
              text-brand-white
              shadow-sm
            "
          >
            <div
              className="
                flex
                items-start
                gap-4
              "
            >
              <div
                className="
                  grid
                  size-12
                  shrink-0
                  place-items-center
                  rounded-2xl
                  bg-brand-yellow
                  text-brand-deep
                "
              >
                <ShieldCheck className="size-5" />
              </div>

              <div>
                <h2
                  className="
                    text-lg
                    font-semibold
                  "
                >
                  Account security
                </h2>

                <p
                  className="
                    mt-1
                    max-w-xl
                    text-sm
                    leading-6
                    text-brand-mint
                  "
                >
                  Your account uses authenticated sessions. Keep your password
                  private and log out on shared devices.
                </p>
              </div>
            </div>
          </section>

          {/* DELETE ACCOUNT */}
          <section
            className="
              rounded-3xl
              bg-brand-white
              p-6
              shadow-sm
            "
          >
            <div
              className="
                flex
                items-start
                gap-4
              "
            >
              <div
                className="
                  grid
                  size-12
                  shrink-0
                  place-items-center
                  rounded-2xl
                  bg-brand-coral/10
                  text-brand-danger
                "
              >
                <Trash2 className="size-5" />
              </div>

              <div className="flex-1">
                <h2
                  className="
                    text-lg
                    font-semibold
                    text-brand-deep
                  "
                >
                  Delete account
                </h2>

                <p
                  className="
                    mt-1
                    max-w-xl
                    text-sm
                    leading-6
                    text-brand-ink
                  "
                >
                  Permanently remove your account, the trips you own and your
                  place in trips you've joined.
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => setConfirmOpen(true)}
                className="
                  rounded-full
                  border-brand-coral/40
                  bg-transparent
                  text-brand-danger
                  hover:bg-brand-coral/10
                  hover:text-brand-danger
                "
              >
                Delete
              </Button>
            </div>
          </section>
        </div>
      </div>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setConfirmOpen(false);
            setDeleteError(null);
          }
        }}
      >
        <AlertDialogContent className="border-0 bg-brand-white text-brand-deep">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-brand-coral/10 text-brand-danger">
              <Trash2 className="size-5" />
            </AlertDialogMedia>

            <AlertDialogTitle>Delete your account?</AlertDialogTitle>

            <AlertDialogDescription className="text-brand-ink">
              Trips you own will be deleted for everyone, with their itinerary,
              availability and expenses. You'll be removed from trips you've
              joined, along with your availability and any expenses you paid
              for. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteError && (
            <p className="rounded-xl bg-brand-coral/10 px-3 py-2 text-sm text-brand-danger">
              {deleteError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={deleting}
              className="bg-brand-danger text-white hover:bg-brand-danger/90"
            >
              {deleting ? "Deleting…" : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
