import { ArrowUpRight, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import TripMap from "@/components/TripMap/trip-map";

interface TripMapPreviewProps {
  tripId: string;
  destination: string;
  onOpenMap: () => void;
  showMembers?: boolean;
}

export default function TripMapPreview({
  tripId,
  destination,
  onOpenMap,
  showMembers = true,
}: TripMapPreviewProps) {
  return (
    <section className="h-full overflow-hidden rounded-3xl bg-brand-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-teal">
            Map preview
          </p>
          <h3 className="mt-1 text-xl font-semibold text-brand-deep">
            Your route
          </h3>
        </div>

        <Button
          size="sm"
          variant="ghost"
          onClick={onOpenMap}
          className="rounded-full text-brand-teal hover:bg-brand-mint/30"
        >
          Open map <ArrowUpRight className="size-4" />
        </Button>
      </div>

      <div className="relative">
        <TripMap
          tripId={tripId}
          destination={destination}
          compact
          showMembers={showMembers}
        />
        <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-brand-deep/90 px-3 py-2 text-xs font-medium text-brand-white backdrop-blur">
          <MapPinned className="size-3.5 text-brand-yellow" />
          Activities with locations are pinned automatically
        </div>
      </div>
    </section>
  );
}
