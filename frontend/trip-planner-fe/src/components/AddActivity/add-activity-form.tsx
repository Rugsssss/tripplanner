import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  Clock3,
  DollarSign,
  Link2,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import DateInput from "@/components/DateInput/date-input";
import {
  createTripItem,
  updateTripItem,
} from "@/api/tripItems.api";
import { createExpense } from "@/api/expenses.api";
import { ApiError } from "@/api/http";
import { useTripMembers } from "@/hooks/useTripMembers";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { usePlaceSearch } from "@/hooks/usePlaceSearch";
import type { PlaceSuggestion } from "@/api/places.api";
import type { CreateTripItemRequest, TripItem } from "@/types/tripItem";
import type { CreateExpenseRequest } from "@/types/expense";

interface AddActivityFormProps {
  tripId: string;
  destination?: string;
  tripStartDate?: string;
  tripEndDate?: string;
  initialItem?: TripItem | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const CATEGORIES = [
  "Attraction",
  "Food & Drink",
  "Transport",
  "Accommodation",
  "Shopping",
  "Outdoor",
  "Activity",
  "Other",
];

const DURATIONS = [
  { label: "30 min", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "1.5 hours", value: 90 },
  { label: "2 hours", value: 120 },
  { label: "3 hours", value: 180 },
  { label: "Half day", value: 240 },
];

// Activity fields that show a server error under their own input.
const ACTIVITY_FIELDS = [
  "title",
  "itemType",
  "itemDate",
  "itemTime",
  "durationMinutes",
  "location",
  "estimatedCost",
  "notes",
  "bookingUrl",
];

export default function AddActivityForm({
  tripId,
  destination,
  tripStartDate,
  tripEndDate,
  initialItem,
  onSuccess,
  onCancel,
}: AddActivityFormProps) {
  const editing = Boolean(initialItem);

  const [placeTerm, setPlaceTerm] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [itemType, setItemType] = useState(initialItem?.itemType ?? "Attraction");
  const [itemDate, setItemDate] = useState(initialItem?.itemDate ?? "");
  const [itemTime, setItemTime] = useState(initialItem?.itemTime?.slice(0, 5) ?? "");
  const [durationMinutes, setDurationMinutes] = useState(
    initialItem?.durationMinutes ?? 60
  );
  const [location, setLocation] = useState(initialItem?.location ?? "");
  const [estimatedCost, setEstimatedCost] = useState(
    initialItem?.estimatedCost != null ? String(initialItem.estimatedCost) : ""
  );
  const [notes, setNotes] = useState(initialItem?.notes ?? "");
  const [bookingUrl, setBookingUrl] = useState(initialItem?.bookingUrl ?? "");

  const [logExpense, setLogExpense] = useState(false);
  // null until edited, so the amount follows the estimated cost until the user types one.
  const [editedExpenseAmount, setExpenseAmount] = useState<string | null>(null);
  const expenseAmount = editedExpenseAmount ?? (editing ? "" : estimatedCost);
  const [paidBy, setPaidBy] = useState("");
  const [participantIds, setParticipantIds] = useState<number[] | null>(null);
  // Set once the activity is created, so a retry only re-sends the expense
  // and the expense can point back at the activity.
  const [savedItemId, setSavedItemId] = useState<number | null>(null);

  const { members, error: membersError } = useTripMembers(tripId);
  const { user } = useCurrentUser();
  const { results: placeResults, loading: placeLoading, error: placeError } =
    usePlaceSearch(placeTerm, destination);

  const defaultPayerId =
    members.find((member) => member.userId === user?.id)?.userId ??
    members[0]?.userId;

  const payerId = paidBy ? Number(paidBy) : defaultPayerId;
  const selectedParticipants =
    participantIds ?? members.map((member) => member.userId);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // The submit button sits below the fold, so bring the first error into view
  // (and focus its field) or a failed save looks like nothing happened.
  useEffect(() => {
    const firstError = formRef.current?.querySelector("[data-field-error]");
    if (!firstError) return;
    firstError.scrollIntoView?.({ behavior: "smooth", block: "center" });
    firstError
      .closest("label")
      ?.querySelector<HTMLElement>("input, select, textarea")
      ?.focus({ preventScroll: true });
  }, [errors]);

  const selectedCount = selectedParticipants.length;

  const dateSummary = useMemo(() => {
    if (!itemDate) return null;
    const date = new Date(`${itemDate}T00:00:00`);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }, [itemDate]);

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};

    if (!title.trim()) next.title = "Title is required";
    if (!itemType.trim()) next.itemType = "Category is required";
    if (!itemDate) next.itemDate = "Date is required";
    if (itemTime && durationMinutes < 15) {
      next.durationMinutes = "Duration must be at least 15 minutes";
    }
    if (bookingUrl.trim() && !/^https?:\/\/\S+$/i.test(bookingUrl.trim())) {
      next.bookingUrl = "Enter a link starting with http:// or https://";
    }

    if (logExpense && !editing) {
      if (!(Number(expenseAmount) > 0)) {
        next.expenseAmount = "Amount must be greater than 0";
      }
      if (!payerId) next.paidBy = "Choose who paid";
      if (selectedParticipants.length === 0) {
        next.participants = "Choose at least one person to split with";
      }
    }

    return next;
  }

  function toggleParticipant(userId: number) {
    setParticipantIds(
      selectedParticipants.includes(userId)
        ? selectedParticipants.filter((id) => id !== userId)
        : [...selectedParticipants, userId]
    );
  }

  function choosePlace(place: PlaceSuggestion) {
    setPlaceTerm(place.name);
    setTitle(place.name);
    setLocation(place.label);
    setItemType(place.category);
    setSuggestionsOpen(false);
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

    const payload: CreateTripItemRequest = {
      title: title.trim(),
      itemType: itemType.trim(),
      itemDate,
      ...(itemTime ? { itemTime } : {}),
      ...(itemTime ? { durationMinutes } : {}),
      ...(location.trim() ? { location: location.trim() } : {}),
      ...(estimatedCost ? { estimatedCost: Number(estimatedCost) } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(bookingUrl.trim() ? { bookingUrl: bookingUrl.trim() } : {}),
    };

    let itemId = savedItemId;

    try {
      if (editing && initialItem) {
        await updateTripItem(tripId, initialItem.id, payload);
      } else if (itemId == null) {
        const created = await createTripItem(tripId, payload);
        itemId = created.id;
        setSavedItemId(created.id);
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 400 || err.status === 409) &&
        err.body &&
        typeof err.body === "object" &&
        Object.keys(err.body).some((key) => ACTIVITY_FIELDS.includes(key))
      ) {
        setErrors(err.body as Record<string, string>);
      } else {
        // e.g. a date the server can't parse comes back with no field name
        setFormError(
          editing
            ? "Could not update the activity. Please try again."
            : "Could not add the activity. Please try again."
        );
      }
      setSubmitting(false);
      return;
    }

    if (!editing && logExpense) {
      const expense: CreateExpenseRequest = {
        title: payload.title,
        totalAmount: Number(expenseAmount),
        paidByUserId: payerId!,
        participantUserIds: selectedParticipants,
        expenseDate: itemDate,
        ...(payload.notes ? { notes: payload.notes } : {}),
        ...(itemId != null ? { tripItemId: itemId } : {}),
      };

      try {
        await createExpense(tripId, expense);
      } catch (err) {
        const message =
          err instanceof ApiError &&
          err.status === 400 &&
          err.body &&
          typeof err.body === "object"
            ? Object.values(err.body as Record<string, string>)[0]
            : null;

        setFormError(
          `Activity added, but the expense could not be saved${
            message ? `: ${message}.` : "."
          } Fix it and submit again, or cancel.`
        );
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    onSuccess();
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="overflow-hidden rounded-[1.75rem] bg-brand-white shadow-lg"
    >
      <div className="flex items-start justify-between gap-4 border-b border-brand-teal/10 px-6 py-5 sm:px-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-teal">
            {editing ? "Edit activity" : "Add to the itinerary"}
          </p>
          <h3 className="mt-1 text-2xl font-semibold tracking-tight text-brand-deep">
            {editing ? "Update your plan" : "What are you doing?"}
          </h3>
          <p className="mt-1 text-sm text-brand-ink">
            Search for a place to prefill the form, or enter everything yourself.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="grid size-10 shrink-0 place-items-center rounded-full text-brand-teal transition hover:bg-brand-mint/35"
          aria-label="Close activity form"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-7 p-6 sm:p-7">
        {!editing && (
          <div className="relative">
            <label className="mb-2 block text-sm font-semibold text-brand-deep">
              Find a place or attraction
            </label>

            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-teal/60" />
              <Input
                value={placeTerm}
                onChange={(event) => {
                  setPlaceTerm(event.target.value);
                  setSuggestionsOpen(true);
                }}
                onFocus={() => setSuggestionsOpen(true)}
                placeholder={
                  destination
                    ? `Search attractions, restaurants or places in ${destination}...`
                    : "Search attractions, restaurants or places..."
                }
                className="h-12 rounded-xl border-brand-teal/20 bg-brand-white pl-11 text-brand-deep placeholder:text-brand-ink/45"
              />
            </div>

            {suggestionsOpen && placeTerm.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-[80] max-h-72 overflow-y-auto rounded-2xl border border-brand-teal/15 bg-brand-white p-2 shadow-xl">
                {placeLoading ? (
                  <p className="px-3 py-4 text-sm text-brand-ink">Finding places…</p>
                ) : placeResults.length > 0 ? (
                  placeResults.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => choosePlace(place)}
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-brand-mint/20"
                    >
                      <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand-deep">
                        <MapPin className="size-4" />
                      </div>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-brand-deep">
                          {place.name}
                        </span>
                        <span className="mt-0.5 block line-clamp-2 text-xs text-brand-ink">
                          {place.label}
                        </span>
                        <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wide text-brand-teal">
                          {place.category}
                        </span>
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-4">
                    <p className="text-sm font-medium text-brand-deep">No place suggestions</p>
                    <p className="mt-1 text-xs text-brand-ink">
                      Keep typing or enter the activity manually below.
                    </p>
                  </div>
                )}
              </div>
            )}

            {placeError && (
              <p className="mt-2 text-xs text-brand-ink">{placeError}</p>
            )}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Activity title *" error={errors.title}>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="British Museum"
              className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>

          <Field label="Category *" error={errors.itemType}>
            <select
              value={itemType}
              onChange={(event) => setItemType(event.target.value)}
              className="h-12 w-full rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-sm text-brand-deep outline-none focus:border-brand-teal/50 focus:ring-4 focus:ring-brand-yellow/20"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Date *" error={errors.itemDate} icon={<CalendarDays className="size-4" />}>
            <DateInput
              value={itemDate}
              min={tripStartDate}
              max={tripEndDate}
              onChange={setItemDate}
              className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>

          <Field label="Start time" error={errors.itemTime} icon={<Clock3 className="size-4" />}>
            <Input
              type="time"
              value={itemTime}
              onChange={(event) => setItemTime(event.target.value)}
              className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>

          <Field label="Duration" error={errors.durationMinutes}>
            <select
              value={durationMinutes}
              disabled={!itemTime}
              onChange={(event) => setDurationMinutes(Number(event.target.value))}
              className="h-12 w-full rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-sm text-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {DURATIONS.map((duration) => (
                <option key={duration.value} value={duration.value}>
                  {duration.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Location" error={errors.location} icon={<MapPin className="size-4" />}>
          <Input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Great Russell Street, London"
            className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Estimated cost" error={errors.estimatedCost} icon={<DollarSign className="size-4" />}>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={estimatedCost}
              onChange={(event) => setEstimatedCost(event.target.value)}
              placeholder="42.00"
              className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>

          <Field label="Notes" error={errors.notes}>
            <Input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Book tickets ahead"
              className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </Field>
        </div>

        <Field label="Booking link" error={errors.bookingUrl} icon={<Link2 className="size-4" />}>
          <Input
            inputMode="url"
            value={bookingUrl}
            onChange={(event) => setBookingUrl(event.target.value)}
            placeholder="https://www.klook.com/activity/..."
            className="h-12 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
          />
        </Field>

        {dateSummary && (
          <div className="flex items-center gap-3 rounded-2xl bg-brand-mint/25 px-4 py-3 text-sm text-brand-ink">
            <Sparkles className="size-4 shrink-0 text-brand-teal" />
            <span>
              {dateSummary}
              {itemTime ? ` · ${itemTime}` : ""}
              {itemTime ? ` · ${formatDuration(durationMinutes)}` : ""}
            </span>
          </div>
        )}

        {!editing && (
          <div className="rounded-2xl border border-brand-teal/10 bg-brand-mint/15 p-4">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-brand-deep">
              <input
                type="checkbox"
                checked={logExpense}
                onChange={(event) => setLogExpense(event.target.checked)}
                className="size-4 accent-brand-teal"
              />
              Also split this as a shared expense
            </label>

            {logExpense && (
              <div className="mt-5 space-y-5 border-t border-brand-teal/10 pt-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Expense amount *" error={errors.expenseAmount}>
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={expenseAmount}
                      onChange={(event) => setExpenseAmount(event.target.value)}
                      className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
                    />
                  </Field>

                  <Field label="Paid by *" error={errors.paidBy}>
                    <select
                      value={paidBy || String(defaultPayerId ?? "")}
                      onChange={(event) => setPaidBy(event.target.value)}
                      className="h-11 w-full rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-sm text-brand-deep"
                    >
                      {members.map((member) => (
                        <option key={member.userId} value={member.userId}>
                          {member.userName}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
                      <Users className="size-4" /> Split between
                    </p>
                    <span className="text-xs text-brand-ink">{selectedCount} selected</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {members.map((member) => {
                      const active = selectedParticipants.includes(member.userId);
                      return (
                        <button
                          key={member.userId}
                          type="button"
                          onClick={() => toggleParticipant(member.userId)}
                          className={
                            active
                              ? "rounded-full bg-brand-teal px-4 py-2 text-sm font-semibold text-brand-white"
                              : "rounded-full bg-brand-white px-4 py-2 text-sm text-brand-deep ring-1 ring-brand-teal/15"
                          }
                        >
                          {member.userName}
                        </button>
                      );
                    })}
                  </div>
                  {errors.participants && (
                    <p data-field-error className="mt-2 text-xs text-brand-danger">
                      {errors.participants}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {membersError && logExpense && (
          <p className="text-sm text-brand-danger">{membersError}</p>
        )}

        {formError && (
          <div className="rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
            {formError}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-brand-teal/10 pt-6 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={submitting}
            className="h-11 rounded-full px-5 text-brand-teal hover:bg-brand-mint/30"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={submitting}
            className="h-11 rounded-full bg-brand-yellow px-7 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            {submitting ? "Saving…" : editing ? "Save changes" : "Add activity"}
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
      {error && (
        <span data-field-error className="mt-1.5 block text-xs text-brand-danger">
          {error}
        </span>
      )}
    </label>
  );
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}
