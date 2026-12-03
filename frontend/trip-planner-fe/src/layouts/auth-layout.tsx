import type { ReactNode } from "react";
import { CalendarDays, MapPinned, Users, WalletCards } from "lucide-react";

interface Props {
  children: ReactNode;
}

export default function AuthLayout({ children }: Props) {
  return (
    <div
      className="
        min-h-dvh
        w-full
        bg-brand-mint
        p-4
        sm:p-6
        lg:p-8
      "
    >
      <div
        className="
          mx-auto
          grid
          min-h-[calc(100dvh-2rem)]
          w-full
          max-w-[1480px]
          overflow-hidden
          rounded-[2rem]
          shadow-2xl
          sm:min-h-[calc(100dvh-3rem)]
          lg:grid-cols-[1.05fr_0.95fr]
          lg:min-h-[calc(100dvh-4rem)]
        "
      >
        {/* Brand panel */}
        <section
          className="
            hidden
            bg-brand-teal
            p-12
            text-brand-white
            lg:flex
            lg:flex-col
            lg:justify-between
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                grid
                size-11
                place-items-center
                rounded-xl
                bg-brand-yellow
                text-brand-deep
              "
            >
              <MapPinned className="size-5" />
            </div>

            <div>
              <p className="font-semibold">TripPlanner</p>

              <p className="text-sm text-brand-mint">Plan better, together.</p>
            </div>
          </div>

          <div className="page-enter max-w-xl">
            <p
              className="
                mb-4
                text-sm
                font-semibold
                uppercase
                tracking-[0.18em]
                text-brand-yellow
              "
            >
              One trip. Everyone in sync.
            </p>

            <h1
              className="
                text-5xl
                font-semibold
                leading-[1.05]
                tracking-tight
                text-brand-white
                xl:text-6xl
              "
            >
              Plan the trip,
              <br />
              not the group chat.
            </h1>

            <p
              className="
                mt-6
                max-w-lg
                text-lg
                leading-8
                text-brand-mint
              "
            >
              Build itineraries, coordinate availability, split costs and keep
              everyone on the same page.
            </p>
          </div>

          <div
            className="
              grid
              grid-cols-2
              gap-3
              stagger
            "
          >
            {[
              [CalendarDays, "Shared itinerary"],
              [Users, "Plan together"],
              [WalletCards, "Split expenses"],
              [MapPinned, "Map your trip"],
            ].map(([Icon, label]) => {
              const FeatureIcon = Icon as typeof CalendarDays;

              return (
                <div
                  key={label as string}
                  className="
                    flex
                    items-center
                    gap-3
                    rounded-2xl
                    border
                    border-white/10
                    bg-white/5
                    p-4
                  "
                >
                  <div
                    className="
                      grid
                      size-9
                      place-items-center
                      rounded-lg
                      bg-brand-mint
                      text-brand-deep
                    "
                  >
                    <FeatureIcon className="size-4" />
                  </div>

                  <span className="text-sm font-medium">{label as string}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Form panel */}
        <section
          className="
            flex
            items-center
            justify-center
            bg-brand-white
            px-6
            py-10
            sm:px-12
            lg:px-16
          "
        >
          <div className="page-enter flex w-full justify-center">{children}</div>
        </section>
      </div>
    </div>
  );
}
