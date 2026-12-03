import { useState } from "react";
import type { TooltipRenderProps } from "react-joyride";
import { globalTourKey } from "./tour-preferences";

interface TourTooltipProps extends TooltipRenderProps {
  storageKey: string;
}

export default function TourTooltip({
  storageKey,
  step,
  primaryProps,
  backProps,
  closeProps,
  index,
  size,
}: TourTooltipProps) {
  const preferenceKey = globalTourKey(storageKey);
  const [hideAll, setHideAll] = useState(
    () => localStorage.getItem(preferenceKey) === "true",
  );

  function markSeen() {
    localStorage.setItem(storageKey, "true");
  }

  function updatePreference(checked: boolean) {
    setHideAll(checked);
    if (checked) {
      localStorage.setItem(preferenceKey, "true");
      markSeen();
    } else {
      localStorage.removeItem(preferenceKey);
    }
  }

  return (
    <div className="relative w-[min(420px,calc(100vw-32px))] rounded-3xl bg-brand-white p-6 shadow-2xl">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-yellow px-3 py-1 text-xs font-semibold text-brand-deep">
        ✨ Guided Tour
      </div>

      <p className="text-lg font-semibold text-brand-deep">{step.content}</p>

      <label className="mt-5 flex cursor-pointer items-center gap-2 text-sm text-brand-ink">
        <input
          type="checkbox"
          checked={hideAll}
          onChange={(event) => updatePreference(event.target.checked)}
          className="size-4 accent-[#004643]"
        />
        Don't show guided tours again
      </label>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-brand-ink">
          Step {index + 1} of {size}
        </span>

        <div className="flex flex-wrap gap-2">
          <button
            {...closeProps}
            onClick={(event) => {
              markSeen();
              closeProps.onClick?.(event);
            }}
            className="rounded-full px-3 py-2 text-sm text-brand-teal"
          >
            Skip tour
          </button>

          {index > 0 && (
            <button
              {...backProps}
              className="rounded-full px-3 py-2 text-sm text-brand-teal"
            >
              Back
            </button>
          )}

          <button
            {...primaryProps}
            className="rounded-full bg-brand-yellow px-5 py-2 font-semibold text-brand-deep"
            onClick={(event) => {
              if (index === size - 1) markSeen();
              primaryProps.onClick?.(event);
            }}
          >
            {index === size - 1 ? "Let's Go" : "Next"}
          </button>
        </div>
      </div>

      <button
        {...closeProps}
        onClick={(event) => {
          markSeen();
          closeProps.onClick?.(event);
        }}
        className="absolute right-4 top-4 text-brand-ink"
        aria-label="Close guided tour"
      >
        ✕
      </button>
    </div>
  );
}
