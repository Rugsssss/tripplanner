import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import TripMap from "./trip-map";
import * as tripItemsApi from "@/api/tripItems.api";
import * as geocodingApi from "@/api/geocoding.api";
import * as tripsApi from "@/api/trips.api";
import type { TripItem } from "@/types/tripItem";

vi.mock("@/api/tripItems.api");
vi.mock("@/api/geocoding.api");
vi.mock("@/api/trips.api");

// Leaflet needs real layout/canvas, so swap the map for plain elements.
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="map">{children}</div>
  ),
  TileLayer: () => null,
  Polyline: () => null,
  Marker: ({ children }: { children: ReactNode }) => (
    <div data-testid="marker">{children}</div>
  ),
  Popup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Tooltip: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn(), fitBounds: vi.fn(), flyTo: vi.fn() }),
}));

const mockedGetItems = vi.mocked(tripItemsApi.getTripItems);
const mockedGeocode = vi.mocked(geocodingApi.geocode);

function sampleItem(overrides: Partial<TripItem> = {}): TripItem {
  return {
    id: 1,
    tripId: 1,
    title: "Temple visit",
    itemType: "ACTIVITY",
    location: "Senso-ji",
    itemDate: "2026-10-02",
    itemTime: "09:00",
    notes: null,
    estimatedCost: null,
    createdAt: "2026-09-01T12:00:00",
    ...overrides,
  };
}

const KNOWN_PLACES: Record<string, { lat: number; lng: number }> = {
  tokyo: { lat: 35.68, lng: 139.76 },
  "senso-ji, tokyo": { lat: 35.71, lng: 139.79 },
  "shibuya crossing, tokyo": { lat: 35.66, lng: 139.7 },
};

describe("TripMap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tripsApi.getTripMembers).mockResolvedValue([]);
    // Pretend everything is cached so the hook doesn't wait between lookups.
    vi.mocked(geocodingApi.getCachedCoordinates).mockReturnValue(null);
    mockedGeocode.mockImplementation(
      async (query) => KNOWN_PLACES[query.toLowerCase()] ?? null
    );
  });

  it("pins located activities in itinerary order", async () => {
    mockedGetItems.mockResolvedValue([
      sampleItem(),
      sampleItem({ id: 2, title: "Scramble", location: "Shibuya Crossing" }),
    ]);

    render(<TripMap tripId="1" destination="Tokyo" />);

    const places = await screen.findByRole("complementary");
    const entries = await within(places).findAllByRole("listitem");
    expect(entries[0]).toHaveTextContent("1Temple visit");
    expect(entries[1]).toHaveTextContent("2Scramble");
    expect(screen.getAllByTestId("marker")).toHaveLength(2);
  });

  it("lists activities that couldn't be placed", async () => {
    mockedGetItems.mockResolvedValue([
      sampleItem(),
      sampleItem({ id: 2, title: "Mystery bar", location: "Unknown alley" }),
      sampleItem({ id: 3, title: "Rest day", location: null }),
    ]);

    render(<TripMap tripId="1" destination="Tokyo" />);

    expect(await screen.findByText("Location not found")).toBeInTheDocument();
    expect(screen.getByText("Mystery bar")).toBeInTheDocument();
    expect(screen.getByText("No location")).toBeInTheDocument();
    // Falls back to the bare location when "<location>, <destination>" fails.
    expect(mockedGeocode).toHaveBeenCalledWith("Unknown alley");
  });

  it("explains when the destination can't be found", async () => {
    mockedGetItems.mockResolvedValue([]);

    render(<TripMap tripId="1" destination="Atlantis" />);

    expect(
      await screen.findByText("Couldn't place Atlantis on the map yet.")
    ).toBeInTheDocument();
  });
});
