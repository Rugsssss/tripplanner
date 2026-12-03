import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";

import { Input } from "@/components/ui/input";

const FORMAT = "DD/MM/YYYY";

interface DateInputProps {
  /** ISO date (yyyy-mm-dd), or "" when empty or not a full date yet. */
  value: string;
  onChange: (isoDate: string) => void;
  /** Goes on the text field, so a <label htmlFor> can point at it. */
  id?: string;
  min?: string;
  max?: string;
  className?: string;
}

// Shows and accepts dates as DD/MM/YYYY whatever the browser's language,
// while the value going in and out stays ISO (yyyy-mm-dd) for the API.
export default function DateInput({
  value,
  onChange,
  id,
  min,
  max,
  className,
}: DateInputProps) {
  const [text, setText] = useState(() => toDisplay(value));
  const [lastValue, setLastValue] = useState(value);
  const textRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  // A new value from outside (the calendar, or a different activity) replaces
  // the text, unless it's just the parent echoing back what was typed.
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== toIso(text)) setText(toDisplay(value));
  }

  const problem = describeProblem(text, min, max);

  useEffect(() => {
    // Lets the browser block the submit and show the message, as it does for min/max.
    textRef.current?.setCustomValidity(problem ?? "");
  }, [problem]);

  function openCalendar() {
    const picker = pickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === "function") {
      picker.showPicker();
    } else {
      picker.focus();
    }
  }

  return (
    <div className="relative">
      <Input
        ref={textRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={FORMAT}
        maxLength={10}
        value={text}
        onChange={(event) => {
          const next = addSlashes(event.target.value);
          setText(next);
          onChange(toIso(next));
        }}
        // The guide below draws the format, so the placeholder itself is hidden
        className={`pr-12 placeholder:text-transparent ${className ?? ""}`}
      />

      {/* Keeps the rest of DD/MM/YYYY in grey after what's been typed. The typed
          part is repeated invisibly (::before) so the grey part (::after) starts
          exactly where it ends. Drawn with CSS so it doesn't become label text. */}
      <span
        aria-hidden="true"
        data-slot="date-guide"
        data-typed={text}
        data-rest={FORMAT.slice(text.length)}
        className="pointer-events-none absolute inset-y-0 left-px flex items-center overflow-hidden whitespace-pre px-2.5 text-base before:invisible before:content-[attr(data-typed)] after:text-brand-ink/40 after:content-[attr(data-rest)] md:text-sm"
      />

      {/* Never shown; only used to open the browser's calendar with the same limits. */}
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        className="pointer-events-none absolute inset-0 opacity-0"
      />

      <button
        type="button"
        onClick={openCalendar}
        aria-label="Open calendar"
        className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-brand-teal transition hover:bg-brand-mint/35"
      >
        <CalendarDays className="size-4" />
      </button>
    </div>
  );
}

// Keeps digits only (8 at most, so the year can't pass four) and adds the slashes.
function addSlashes(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
}

function toDisplay(isoDate: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

function toIso(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return "";

  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  // Rejects dates like 31/02 that would roll over into the next month
  if (
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return "";
  }
  return `${year}-${month}-${day}`;
}

function describeProblem(text: string, min?: string, max?: string) {
  // An empty field is left to the form's own "required" check
  if (!text) return null;

  const isoDate = toIso(text);
  if (!isoDate) return `Enter the date as ${FORMAT}`;

  // ISO yyyy-mm-dd strings compare correctly as plain strings
  const tooEarly = min && isoDate < min;
  const tooLate = max && isoDate > max;
  if (!tooEarly && !tooLate) return null;

  if (min && max) return `Pick a date between ${inWords(min)} and ${inWords(max)}`;
  return tooEarly
    ? `Pick a date on or after ${inWords(min!)}`
    : `Pick a date on or before ${inWords(max!)}`;
}

function inWords(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
