import { useState, type FormEvent } from "react";

import { Plus, ReceiptText, Trash2, WalletCards } from "lucide-react";

import { createExpense, deleteExpense } from "@/api/expenses.api";
import { ApiError } from "@/api/http";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/DateInput/date-input";

import { useAudPreview } from "@/hooks/useAudPreview";
import { useCountry } from "@/hooks/useCountry";
import { useExpenses } from "@/hooks/useExpenses";
import { useTripMembers } from "@/hooks/useTripMembers";
import { useCurrentUser } from "@/hooks/useCurrentUser";

import {
  BASE_CURRENCY,
  CURRENCIES,
  currencyForCountry,
  currencyName,
  formatMoney,
  formatRate,
} from "@/utils/currency";

interface ExpensesProps {
  tripId: string;
  tripDestination?: string;
  tripStartDate?: string;
  tripEndDate?: string;
  readOnly?: boolean;
  // Called after an expense is added or deleted, e.g. to refresh the budget.
  onChange?: () => void;
}

export default function Expenses({
  tripId,
  tripDestination,
  tripStartDate,
  tripEndDate,
  readOnly = false,
  onChange,
}: ExpensesProps) {
  const { expenses, balances, loading, error, refetch } = useExpenses(tripId);

  const { members } = useTripMembers(tripId);

  const { user } = useCurrentUser();

  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");

  const [amount, setAmount] = useState("");

  const country = useCountry(tripDestination);

  // starts in the destination's currency (JPY for Tokyo) until someone picks one,
  // and isn't cleared on reset, so several expenses in a row keep the same currency
  const [chosenCurrency, setChosenCurrency] = useState<string | null>(null);

  const currency =
    chosenCurrency ?? currencyForCountry(country?.code) ?? BASE_CURRENCY;

  const [paidBy, setPaidBy] = useState("");

  const [expenseDate, setExpenseDate] = useState("");

  const [notes, setNotes] = useState("");

  const [participantIds, setParticipantIds] = useState<number[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const {
    preview,
    error: previewError,
    converting,
  } = useAudPreview(amount, currency, expenseDate);

  const totalSpent = expenses.reduce(
    (sum, expense) => sum + Number(expense.totalAmount),
    0,
  );

  const ownBalance = balances.find((balance) => balance.userId === user?.id);

  const owner =
    members.find((member) => member.userId === user?.id)?.role === "OWNER";

  function openForm() {
    const defaultPayer =
      user?.id && members.some((member) => member.userId === user.id)
        ? user.id
        : members[0]?.userId;

    setPaidBy(defaultPayer ? String(defaultPayer) : "");

    setParticipantIds(members.map((member) => member.userId));

    setShowForm(true);
  }

  function resetForm() {
    setTitle("");
    setAmount("");
    setPaidBy("");
    setExpenseDate("");
    setNotes("");
    setParticipantIds([]);
    setFormError(null);
    setShowForm(false);
  }

  function toggleParticipant(id: number) {
    setParticipantIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (
      !title.trim() ||
      Number(amount) <= 0 ||
      !paidBy ||
      participantIds.length === 0
    ) {
      setFormError(
        "Complete all required fields and select at least one participant.",
      );

      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await createExpense(tripId, {
        title: title.trim(),

        totalAmount: Number(amount),

        currency,

        paidByUserId: Number(paidBy),

        participantUserIds: participantIds,

        ...(expenseDate
          ? {
              expenseDate,
            }
          : {}),

        ...(notes.trim()
          ? {
              notes: notes.trim(),
            }
          : {}),
      });

      resetForm();
      refetch();
      onChange?.();
    } catch (err) {
      // currency problems (rate API down, unsupported code) are worth spelling out
      const currencyMessage =
        err instanceof ApiError &&
        typeof (err.body as Record<string, unknown> | null)?.currency ===
          "string"
          ? err.message
          : null;

      setFormError(
        currencyMessage ?? "Could not save the expense. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this expense?")) {
      return;
    }

    try {
      await deleteExpense(id);
      refetch();
      onChange?.();
    } catch {
      window.alert("Unable to delete this expense.");
    }
  }

  return (
    <section className="mt-8">
      {/* Header */}
      <div
        className="
          flex
          flex-col
          gap-4
          sm:flex-row
          sm:items-end
          sm:justify-between
        "
      >
        <div>
          <h2
            className="
              text-2xl
              font-semibold
              tracking-tight
              text-brand-deep
              sm:text-3xl
            "
          >
            Expenses
          </h2>

          <p
            className="
              mt-1
              text-sm
              text-brand-ink
            "
          >
            Track shared spending and see who owes what.
          </p>
        </div>

        {!readOnly && (
          <Button
            data-tour="expense-add"
            onClick={() => (showForm ? resetForm() : openForm())}
            className="
              h-11
              rounded-full
              bg-brand-yellow
              px-6
              font-semibold
              text-brand-deep
              hover:bg-brand-yellow/90
            "
          >
            <Plus className="size-4" />

            {showForm ? "Close" : "Add expense"}
          </Button>
        )}
      </div>

      {/* Summary */}
      <div
        className="
          mt-6
          grid
          grid-cols-1
          gap-4
          sm:grid-cols-2
        "
        data-tour="expense-summary"
      >
        <div
          className="
            rounded-3xl
            bg-brand-teal
            p-6
            text-brand-white
          "
        >
          <ReceiptText className="size-5 text-brand-yellow" />

          <p
            className="
              mt-5
              text-sm
              text-brand-mint
            "
          >
            Total trip expenses (AUD)
          </p>

          <p
            className="
              mt-1
              text-3xl
              font-semibold
            "
          >
            ${totalSpent.toFixed(2)}
          </p>
        </div>

        <div
          className="
            rounded-3xl
            bg-brand-white
            p-6
          "
        >
          <WalletCards className="size-5 text-brand-teal" />

          <p
            className="
              mt-5
              text-sm
              text-brand-ink
            "
          >
            Your balance
          </p>

          <p
            className="
              mt-1
              text-3xl
              font-semibold
              text-brand-deep
            "
          >
            {ownBalance ? formatBalance(ownBalance.netBalance) : "$0.00"}
          </p>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="
            mt-6
            rounded-3xl
            bg-brand-white
            p-6
            shadow-sm
          "
        >
          <h3
            className="
              text-xl
              font-semibold
              text-brand-deep
            "
          >
            Add an expense
          </h3>

          <div
            className="
              mt-5
              grid
              gap-5
              sm:grid-cols-2
            "
          >
            <Field label="Expense title *">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Dinner"
                className="text-brand-deep"
              />
            </Field>

            <Field label="Amount *">
              <div className="flex gap-2">
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="120.00"
                  className="text-brand-deep"
                />

                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setChosenCurrency(e.target.value)}
                  className="
                    h-10
                    w-24
                    shrink-0
                    rounded-md
                    border
                    border-brand-teal/20
                    bg-brand-white
                    px-2
                    text-sm
                    text-brand-deep
                  "
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code} title={currencyName(code)}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              {currency !== BASE_CURRENCY && Number(amount) > 0 && (
                <p
                  className={
                    previewError
                      ? "mt-2 text-xs text-brand-danger"
                      : "mt-2 text-xs text-brand-ink"
                  }
                >
                  {previewError ??
                    (converting || !preview
                      ? "Converting to AUD…"
                      : `≈ ${formatMoney(preview.audAmount)} AUD`)}
                </p>
              )}
            </Field>

            <Field label="Paid by *">
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="
                  h-10
                  w-full
                  rounded-md
                  border
                  border-brand-teal/20
                  bg-brand-white
                  px-3
                  text-sm
                  text-brand-deep
                "
              >
                <option value="">Select payer</option>

                {members.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.userName}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Date">
              <DateInput
                value={expenseDate}
                min={tripStartDate}
                max={tripEndDate}
                onChange={setExpenseDate}
                className="text-brand-deep"
              />
            </Field>
          </div>

          <div className="mt-5">
            <p
              className="
                mb-2
                text-sm
                font-semibold
                text-brand-deep
              "
            >
              Split equally between *
            </p>

            <div className="flex flex-wrap gap-2">
              {members.map((member) => {
                const active = participantIds.includes(member.userId);

                return (
                  <button
                    key={member.userId}
                    type="button"
                    onClick={() => toggleParticipant(member.userId)}
                    className={
                      active
                        ? `
                            rounded-full
                            bg-brand-teal
                            px-4
                            py-2
                            text-sm
                            font-semibold
                            text-brand-white
                          `
                        : `
                            rounded-full
                            bg-brand-mint/35
                            px-4
                            py-2
                            text-sm
                            text-brand-deep
                          `
                    }
                  >
                    {member.userName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <Field label="Notes">
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                className="text-brand-deep"
              />
            </Field>
          </div>

          {formError && (
            <p
              className="
                mt-4
                text-sm
                text-brand-danger
              "
            >
              {formError}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="
              mt-6
              h-11
              rounded-full
              bg-brand-yellow
              px-6
              font-semibold
              text-brand-deep
              hover:bg-brand-yellow/90
            "
          >
            {submitting ? "Saving…" : "Save expense"}
          </Button>
        </form>
      )}

      {/* Expense list */}
      <div className="mt-8"   data-tour="expense-list">
        {loading ? (
          <p className="text-brand-ink">Loading expenses…</p>
        ) : error ? (
          <p className="text-brand-danger">{error}</p>
        ) : expenses.length === 0 ? (
          <div
            className="
              rounded-3xl
              border
              border-brand-teal/15
              bg-brand-white/40
              px-6
              py-14
              text-center
            "
          >
            <ReceiptText
              className="
                mx-auto
                size-8
                text-brand-teal
              "
            />

            <h3
              className="
                mt-4
                text-lg
                font-semibold
                text-brand-deep
              "
            >
              No expenses yet
            </h3>

            <p
              className="
                mt-1
                text-sm
                text-brand-ink
              "
            >
              Add the first shared expense for this trip.
            </p>
          </div>
        ) : (
          <div className="stagger space-y-3">
            {expenses.map((expense) => {
              const canDelete =
                !readOnly && (owner || expense.createdByUserId === user?.id);

              return (
                <div
                  key={expense.id}
                  className="
                      flex
                      flex-col
                      gap-4
                      rounded-3xl
                      bg-brand-white
                      p-5
                      shadow-sm
                      sm:flex-row
                      sm:items-center
                      sm:justify-between
                    "
                >
                  <div>
                    <h3
                      className="
                          text-lg
                          font-semibold
                          text-brand-deep
                        "
                    >
                      {expense.title}
                    </h3>

                    <p
                      className="
                          mt-1
                          text-sm
                          text-brand-ink
                        "
                    >
                      Paid by {expense.paidByUserName}
                      {expense.expenseDate
                        ? ` · ${formatDate(expense.expenseDate)}`
                        : ""}
                    </p>

                    <p
                      className="
                          mt-2
                          text-xs
                          text-brand-ink/70
                        "
                    >
                      Split between {expense.splits.length}{" "}
                      {expense.splits.length === 1 ? "person" : "people"}
                      {expense.currency !== BASE_CURRENCY &&
                        ` · 1 ${expense.currency} = ${formatRate(expense.exchangeRate)} AUD`}
                    </p>
                  </div>

                  <div
                    className="
                        flex
                        items-center
                        gap-3
                      "
                  >
                    {expense.currency !== BASE_CURRENCY && (
                      <span
                        className="
                            text-sm
                            text-brand-ink
                          "
                      >
                        {formatMoney(expense.originalAmount, expense.currency)}{" "}
                        {expense.currency} →
                      </span>
                    )}

                    <span
                      className="
                          rounded-full
                          bg-brand-yellow
                          px-4
                          py-2
                          text-sm
                          font-semibold
                          text-brand-deep
                        "
                    >
                      ${Number(expense.totalAmount).toFixed(2)}
                    </span>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(expense.id)}
                        className="
                            grid
                            size-9
                            place-items-center
                            rounded-full
                            text-brand-danger
                            transition
                            hover:bg-brand-coral/10
                          "
                        aria-label="Delete expense"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Balances */}
      {balances.length > 0 && (
        <div className="mt-10"   data-tour="group-balances">
          <h3
            className="
              text-xl
              font-semibold
              text-brand-deep
            "
          >
            Group balances
          </h3>

          <div
            className="
              mt-4
              grid
              grid-cols-1
              gap-3
              sm:grid-cols-2
              xl:grid-cols-3
            "
          >
            {balances.map((balance) => (
              <div
                key={balance.userId}
                className="
                    rounded-2xl
                    bg-brand-white/70
                    p-4
                  "
              >
                <p
                  className="
                      font-semibold
                      text-brand-deep
                    "
                >
                  {balance.userName}
                </p>

                <p
                  className="
                      mt-2
                      text-sm
                      text-brand-ink
                    "
                >
                  Paid ${Number(balance.totalPaid).toFixed(2)}
                </p>

                <p
                  className="
                      text-sm
                      text-brand-ink
                    "
                >
                  Share ${Number(balance.totalOwed).toFixed(2)}
                </p>

                <p
                  className={
                    Number(balance.netBalance) >= 0
                      ? "mt-3 font-semibold text-brand-teal"
                      : "mt-3 font-semibold text-brand-danger"
                  }
                >
                  {formatBalance(balance.netBalance)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span
        className="
          mb-2
          block
          text-sm
          font-semibold
          text-brand-deep
        "
      >
        {label}
      </span>

      {children}
    </label>
  );
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatBalance(amount: number) {
  const value = Number(amount);

  if (value === 0) {
    return "$0.00 settled";
  }

  if (value > 0) {
    return `+$${value.toFixed(2)} to receive`;
  }

  return `-$${Math.abs(value).toFixed(2)} owed`;
}
