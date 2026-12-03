import { useState, type FormEvent, type ReactNode } from "react";
import { CalendarDays, Clock3, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import DateInput from "@/components/DateInput/date-input";
import {
  createAvailability,
  updateAvailability,
} from "@/api/availability.api";
import { ApiError } from "@/api/http";
import type { Availability, CreateAvailabilityRequest } from "@/types/availability";

interface AddAvailabilityFormProps {
  tripId: string;
  initialValue?: Availability | null;
  tripStartDate?: string;
  tripEndDate?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AddAvailabilityForm({
  tripId,
  initialValue,
  tripStartDate,
  tripEndDate,
  onSuccess,
  onCancel,
}: AddAvailabilityFormProps) {
  const editing = Boolean(initialValue);
  const [date, setDate] = useState(initialValue?.date ?? "");
  const [startTime, setStartTime] = useState(
    initialValue?.startTime?.slice(0, 5) ?? ""
  );
  const [endTime, setEndTime] = useState(
    initialValue?.endTime?.slice(0, 5) ?? ""
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (!date) next.date = "Date is required";
    if (!startTime) next.startTime = "Start time is required";
    if (!endTime) next.endTime = "End time is required";
    if (startTime && endTime && endTime <= startTime) {
      next.endTime = "End time must be after start time";
    }
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const payload: CreateAvailabilityRequest = {
      date,
      startTime,
      endTime,
    };

    try {
      if (initialValue) {
        await updateAvailability(initialValue.id, payload);
      } else {
        await createAvailability(tripId, payload);
      }
      onSuccess();
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 400 &&
        err.body &&
        typeof err.body === "object"
      ) {
        const { availability, ...fieldErrors } = err.body as Record<
          string,
          string
        >;
        setErrors(fieldErrors);
        if (availability) setFormError(availability);
      } else {
        setFormError(
          editing
            ? "Could not update this availability slot."
            : "Could not add your availability. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl bg-brand-white p-6 shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-teal">
            {editing ? "Edit availability" : "Share availability"}
          </p>
          <h3 className="mt-1 text-xl font-semibold text-brand-deep">
            {editing ? "Update your free time" : "When are you free?"}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="grid size-9 place-items-center rounded-full text-brand-teal hover:bg-brand-mint/30"
          aria-label="Close availability form"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-6 space-y-5">
        <Field label="Date *" error={errors.date} icon={<CalendarDays className="size-4" />}>
          <DateInput
            value={date}
            min={tripStartDate}
            max={tripEndDate}
            onChange={setDate}
            className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From *" error={errors.startTime} icon={<Clock3 className="size-4" />}>
            <Input
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>

          <Field label="To *" error={errors.endTime} icon={<Clock3 className="size-4" />}>
            <Input
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>
        </div>

        {formError && (
          <div className="rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
            {formError}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-brand-teal/10 pt-5">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-full text-brand-teal hover:bg-brand-mint/30"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            {submitting ? "Saving…" : editing ? "Save changes" : "Add availability"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  icon,
  children,
}: {
  label: string;
  error?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-deep">
        {icon}
        {label}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-xs text-brand-danger">{error}</span>}
    </label>
  );
}
