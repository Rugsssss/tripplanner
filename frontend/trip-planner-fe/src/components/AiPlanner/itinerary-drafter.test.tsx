import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ItineraryDrafter from "./itinerary-drafter";
import * as aiApi from "@/api/ai.api";
import * as tripItemsApi from "@/api/tripItems.api";
import * as placesApi from "@/api/places.api";
import * as placePhotoApi from "@/api/placePhoto.api";
import type { AiSuggestedItem } from "@/api/ai.api";
import type { PlaceSuggestion } from "@/api/places.api";
import type { TripItem } from "@/types/tripItem";

// Keep toTripItemRequest real; only the network call is faked.
vi.mock("@/api/ai.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/ai.api")>()),
  draftItinerary: vi.fn(),
}));
vi.mock("@/api/tripItems.api");
vi.mock("@/api/places.api");
vi.mock("@/api/placePhoto.api");
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const suggestion = (overrides: Partial<AiSuggestedItem>): AiSuggestedItem => ({
  title: "Kinkaku-ji",
  itemType: "Attraction",
  location: "Kita, Kyoto",
  itemDate: "2099-04-01",
  itemTime: "09:00:00",
  durationMinutes: 90,
  estimatedCost: 8,
  notes: "Go early.",
  wikipediaTitle: "Kinkaku-ji",
  ...overrides,
});

function renderDrafter(dayCount = 2) {
  const onItemsAdded = vi.fn();
  render(
    <ItineraryDrafter
      tripId="7"
      destination="Kyoto, Japan"
      dayCount={dayCount}
      groupSize={2}
      onItemsAdded={onItemsAdded}
    />,
  );
  return { onItemsAdded };
}

describe("ItineraryDrafter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(aiApi.draftItinerary).mockResolvedValue({
      summary: "Temples first, food after.",
      currency: "AUD",
      items: [
        suggestion({}),
        suggestion({
          title: "Made-up Cafe",
          itemType: "Food & Drink",
          itemTime: "12:30:00",
          estimatedCost: 30,
          wikipediaTitle: null,
        }),
      ],
    });
    // The map check finds Kinkaku-ji but not the invented cafe.
    vi.mocked(placesApi.searchPlaces).mockImplementation(async (query) =>
      query === "Kinkaku-ji" ? [{ id: "1" } as PlaceSuggestion] : [],
    );
    vi.mocked(placePhotoApi.findPlaceThumbnails).mockResolvedValue({});
    vi.mocked(tripItemsApi.createTripItem).mockResolvedValue({} as TripItem);
  });

  it("adds only the ticked suggestions, leaving places the map can't find unticked", async () => {
    const user = userEvent.setup();
    const { onItemsAdded } = renderDrafter();

    await user.type(screen.getByLabelText("What are you into?"), "temples");
    await user.click(screen.getByRole("button", { name: /draft itinerary/i }));

    expect(await screen.findByText("Temples first, food after.")).toBeInTheDocument();
    expect(aiApi.draftItinerary).toHaveBeenCalledWith("7", {
      interests: "temples",
      pace: "BALANCED",
      budgetLevel: "MID",
    });

    await screen.findByText(/not found on the map/i);
    const [kinkaku, cafe] = screen.getAllByRole("checkbox");
    expect(kinkaku).toBeChecked();
    await waitFor(() => expect(cafe).not.toBeChecked());

    await user.click(screen.getByRole("button", { name: "Add 1 activity" }));

    await waitFor(() => expect(onItemsAdded).toHaveBeenCalledWith([expect.anything()]));
    expect(tripItemsApi.createTripItem).toHaveBeenCalledTimes(1);
    expect(tripItemsApi.createTripItem).toHaveBeenCalledWith(
      "7",
      expect.objectContaining({
        title: "Kinkaku-ji",
        itemDate: "2099-04-01",
        itemTime: "09:00",
        // $8 per person x 2 travellers: activity costs are for the group.
        estimatedCost: 16,
      }),
    );
  });

  it("shows the error message when the AI planner can't respond", async () => {
    vi.mocked(aiApi.draftItinerary).mockRejectedValue(
      new Error("The AI planner is busy right now. Please try again in a minute."),
    );
    const user = userEvent.setup();
    renderDrafter();

    await user.click(screen.getByRole("button", { name: /draft itinerary/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("busy right now");
    expect(tripItemsApi.createTripItem).not.toHaveBeenCalled();
  });

  it("asks for trip dates before drafting", () => {
    renderDrafter(0);

    expect(screen.getByText(/add dates to this trip first/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /draft itinerary/i })).not.toBeInTheDocument();
  });

  it("explains that long trips are only planned for the first 10 days", () => {
    renderDrafter(14);

    expect(screen.getByText(/drafts the first 10 days/i)).toBeInTheDocument();
  });
});
