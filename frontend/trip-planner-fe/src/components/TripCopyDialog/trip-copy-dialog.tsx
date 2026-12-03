import { useState, type FormEvent } from "react";
import { Copy, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { copyPublicTrip } from "@/api/trips.api";
import { ApiError } from "@/api/http";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/DateInput/date-input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Trip } from "@/types/trip";

interface TripCopyDialogProps {
  trip: Trip;
  buttonLabel?: string;
  buttonClassName?: string;
}

export default function TripCopyDialog({
  trip,
  buttonLabel = "Use this trip",
  buttonClassName = "",
}: TripCopyDialogProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(`${trip.name} Copy`);
  const [startDate, setStartDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !startDate) return;

    setSubmitting(true);
    setError(null);

    try {
      const copied = await copyPublicTrip(trip.id, {
        name: name.trim(),
        startDate,
      });

      setOpen(false);
      navigate(`/trip/${copied.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn't copy this trip. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-yellow px-5 text-sm font-semibold text-brand-deep transition hover:bg-brand-yellow/90 ${buttonClassName}`}
      >
        <Copy className="size-4" />
        {buttonLabel}
      </DialogTrigger>

      <DialogContent className="border-0 bg-brand-white text-brand-deep sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="size-5 text-brand-teal" />
            Make it yours
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm leading-6 text-brand-ink">
          We&apos;ll copy the itinerary and shift every activity to your new
          dates. Members, invitations, availability and expenses stay with the
          original trip.
        </p>

        <form onSubmit={handleSubmit} className="mt-3 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Trip name</span>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold">New start date</span>
            <DateInput
              value={startDate}
              onChange={setStartDate}
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting || !name.trim() || !startDate}
            className="h-11 w-full rounded-full bg-brand-yellow font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            <Copy className="size-4" />
            {submitting ? "Creating your copy…" : "Create my trip"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
