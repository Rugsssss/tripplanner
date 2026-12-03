import { useState, type FormEvent } from "react";
import { PiggyBank } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTripBudget } from "@/api/expenses.api";
import { useTripBudget } from "@/hooks/useTripBudget";

interface TripBudgetProps {
  tripId: string;
  isOwner: boolean;
  // Bump this to reload the numbers after expenses change elsewhere.
  refreshKey?: number;
}

export default function TripBudget({ tripId, isOwner, refreshKey = 0 }: TripBudgetProps) {
  const { budget, setBudget, loading, error } = useTripBudget(tripId, refreshKey);
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading || error || !budget) return null;

  const limit = budget.budget != null ? Number(budget.budget) : null;
  const spent = Number(budget.spent);
  const upcoming = Number(budget.upcoming);
  const remaining = budget.remaining != null ? Number(budget.remaining) : null;
  const overBudget = remaining != null && remaining < 0;

  function openEditor() {
    setAmount(limit != null ? String(limit) : "");
    setSaveError(null);
    setEditing(true);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();

    const value = amount.trim() === "" ? null : Number(amount);
    if (value != null && (Number.isNaN(value) || value < 0)) {
      setSaveError("Enter an amount of 0 or more, or leave it empty to clear it.");
      return;
    }

    setSaving(true);
    try {
      setBudget(await updateTripBudget(tripId, value));
      setEditing(false);
    } catch {
      setSaveError("Could not save the budget. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8 rounded-3xl bg-brand-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-brand-teal text-brand-white">
            <PiggyBank className="size-5" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-brand-deep">Trip budget</h3>
            <p className="text-sm text-brand-ink">
              {limit != null
                ? "Logged expenses plus activities still to be paid for."
                : isOwner
                  ? "Set a budget to see how much is left."
                  : "No budget has been set for this trip."}
            </p>
          </div>
        </div>

        {isOwner && !editing && (
          <Button
            variant="outline"
            onClick={openEditor}
            className="rounded-full border-brand-teal/25 text-brand-teal"
          >
            {limit != null ? "Edit budget" : "Set budget"}
          </Button>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSave} className="mt-5 flex flex-wrap items-start gap-3">
          <div className="min-w-48 flex-1">
            <label htmlFor="trip-budget" className="sr-only">
              Budget amount
            </label>
            <Input
              id="trip-budget"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="2000.00"
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
            {saveError && (
              <p className="mt-2 text-sm text-brand-danger">{saveError}</p>
            )}
          </div>
          <Button
            type="submit"
            disabled={saving}
            className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            Save
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setEditing(false)}
            className="h-11 rounded-full text-brand-teal hover:bg-brand-mint/35 hover:text-brand-teal"
          >
            Cancel
          </Button>
        </form>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Budget" value={limit != null ? money(limit) : "—"} />
        <Stat label="Spent" value={money(spent)} />
        <Stat label="Still planned" value={money(upcoming)} />
        <Stat
          label={overBudget ? "Over budget" : "Left"}
          value={remaining != null ? money(Math.abs(remaining)) : "—"}
          warn={overBudget}
        />
      </dl>

      {limit != null && limit > 0 && (
        <div
          className="mt-5 flex h-3 overflow-hidden rounded-full bg-brand-mint/35"
          role="img"
          aria-label={`${money(spent + upcoming)} of ${money(limit)} used or planned`}
        >
          <div
            className={overBudget ? "bg-brand-coral" : "bg-brand-teal"}
            style={{ width: `${Math.min(100, (spent / limit) * 100)}%` }}
          />
          <div
            className="bg-brand-yellow"
            style={{
              width: `${Math.max(0, Math.min(100 - (spent / limit) * 100, (upcoming / limit) * 100))}%`,
            }}
          />
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-teal">
        {label}
      </dt>
      <dd className={`mt-1 text-2xl font-semibold ${warn ? "text-brand-danger" : "text-brand-deep"}`}>
        {value}
      </dd>
    </div>
  );
}

function money(amount: number) {
  return `$${amount.toFixed(2)}`;
}
