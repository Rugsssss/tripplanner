import { BedDouble, ExternalLink, Plane, Ticket } from "lucide-react";
import { useBookingLinks } from "@/hooks/useBookingLinks";

interface BookingLinksProps {
  tripId: string;
  destination?: string;
}

const CATEGORY_ICONS: Record<string, typeof Plane> = {
  Flights: Plane,
  Accommodation: BedDouble,
  Activities: Ticket,
};

// Search links for flights, stays and activities at the trip's destination.
export default function BookingLinks({ tripId, destination }: BookingLinksProps) {
  const { links } = useBookingLinks(tripId, destination);

  if (links.length === 0) return null;

  return (
    <section className="mt-6 rounded-3xl bg-brand-white p-6 shadow-sm">
      <h3 className="text-xl font-semibold text-brand-deep">Find and book</h3>
      <p className="mt-1 text-sm text-brand-ink">
        Search for {destination ?? "this trip"} on your dates, then paste the
        booking link into an activity.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {links.map((link) => {
          const Icon = CATEGORY_ICONS[link.category] ?? ExternalLink;

          return (
            <a
              key={link.provider}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-brand-teal/15 px-4 py-3 transition hover:bg-brand-mint/25"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint/45 text-brand-teal">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-brand-deep">
                  {link.category}
                </span>
                <span className="block text-xs text-brand-ink">
                  {link.provider}
                </span>
              </span>
              <ExternalLink className="ml-auto size-4 shrink-0 text-brand-teal/60" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
