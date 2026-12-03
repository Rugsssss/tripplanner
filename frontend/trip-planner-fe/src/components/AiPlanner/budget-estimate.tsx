import { useState } from "react";
import { Lightbulb, Loader2, Wallet } from "lucide-react";

import { estimateBudget, type AiBudget, type AiBudgetLevel } from "@/api/ai.api";
import { Button } from "@/components/ui/button";
import { ErrorNote, SectionCard, Segmented } from "./ai-shared";
import { BUDGET_LEVELS, formatMoney } from "./ai-utils";

const CATEGORIES = [
  { key: "accommodation", label: "Accommodation" },
  { key: "food", label: "Food" },
  { key: "transport", label: "Getting around" },
  { key: "activities", label: "Activities" },
] as const;

export default function BudgetEstimate({
  tripId,
  hasDates,
  memberCount,
}: {
  tripId: string;
  hasDates: boolean;
  memberCount: number;
}) {
  const [budgetLevel, setBudgetLevel] = useState<AiBudgetLevel>("MID");
  const [travellers, setTravellers] = useState(Math.max(1, Math.min(20, memberCount)));
  const [budget, setBudget] = useState<AiBudget | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEstimate() {
    setLoading(true);
    setError(null);
    try {
      setBudget(await estimateBudget(tripId, { budgetLevel, travellers }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The AI planner couldn't respond.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SectionCard
      icon={<Wallet className="size-5" />}
      title="Budget estimate"
      description="Typical costs at your destination, compared with what you've planned so far."
    >
      {!hasDates ? (
        <p className="rounded-2xl bg-brand-mint/30 px-4 py-3 text-sm text-brand-ink">
          Add dates to this trip first so the estimate covers the right number of days.
        </p>
      ) : (
        <div className="space-y-5">
          <Segmented label="Travel style" options={BUDGET_LEVELS} value={budgetLevel} onChange={setBudgetLevel} />

          <div>
            <label htmlFor="ai-travellers" className="mb-2 block text-sm font-semibold text-brand-deep">
              Travellers
            </label>
            <input
              id="ai-travellers"
              type="number"
              min={1}
              max={20}
              value={travellers}
              onChange={(event) =>
                setTravellers(Math.max(1, Math.min(20, Number(event.target.value) || 1)))
              }
              className="h-11 w-24 rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-brand-deep"
            />
          </div>

          <Button
            onClick={handleEstimate}
            disabled={loading}
            className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
            {loading ? "Estimating…" : budget ? "Estimate again" : "Estimate budget"}
          </Button>
        </div>
      )}

      {error && <ErrorNote message={error} />}

      {budget && <BudgetResult budget={budget} />}
    </SectionCard>
  );
}

function BudgetResult({ budget }: { budget: AiBudget }) {
  const money = (value: number) => formatMoney(value, budget.currency);
  const largest = Math.max(...CATEGORIES.map(({ key }) => budget.perPersonPerDay[key]), 1);
  const plannedShare = budget.tripTotal > 0 ? Math.min(1, budget.plannedSoFar / budget.tripTotal) : 0;

  return (
    <div className="mt-7 border-t border-brand-teal/10 pt-6 animate-in fade-in duration-300">
      <p className="text-sm font-semibold text-brand-deep">Per person, per day</p>
      <ul className="stagger mt-3 space-y-2.5">
        {CATEGORIES.map(({ key, label }) => (
          <li key={key} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm">
            <span className="text-brand-ink">{label}</span>
            <span className="h-2 overflow-hidden rounded-full bg-brand-mint/40">
              <span
                className="block h-full origin-left rounded-full bg-brand-teal transition-transform duration-700"
                style={{ transform: `scaleX(${budget.perPersonPerDay[key] / largest})` }}
              />
            </span>
            <span className="font-semibold text-brand-deep">{money(budget.perPersonPerDay[key])}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-brand-mint/25 p-4">
          <dt className="text-xs text-brand-ink">Per person, per day</dt>
          <dd className="mt-1 text-2xl font-semibold text-brand-deep">{money(budget.perPersonPerDayTotal)}</dd>
        </div>
        <div className="rounded-2xl bg-brand-teal p-4 text-brand-white">
          <dt className="text-xs text-brand-mint">
            Whole trip · {budget.days} {budget.days === 1 ? "day" : "days"} · {budget.travellers}{" "}
            {budget.travellers === 1 ? "person" : "people"}
          </dt>
          <dd className="mt-1 text-2xl font-semibold">{money(budget.tripTotal)}</dd>
        </div>
      </dl>

      <div className="mt-5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-brand-ink">Costs in your plan so far</span>
          <span className="font-semibold text-brand-deep">
            {money(budget.plannedSoFar)} of ~{money(budget.tripTotal)}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-mint/40">
          <div
            className="h-full origin-left rounded-full bg-brand-yellow transition-transform duration-700"
            style={{ transform: `scaleX(${plannedShare})` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-brand-ink/70">
          The total of the estimated costs on your trip's activities.
        </p>
      </div>

      {budget.tips.length > 0 && (
        <div className="mt-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
            <Lightbulb className="size-4 text-brand-yellow" />
            Money-saving tips
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-brand-ink">
            {budget.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 text-xs text-brand-ink/70">
        AI estimates from typical prices. Real costs vary, so treat these as a rough guide.
      </p>
    </div>
  );
}
