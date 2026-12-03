import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TripCard from "./TripCard";

const navigate = vi.fn();
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("@/hooks/useTripImage", () => ({
  useTripImage: () => ({ src: null, onError: vi.fn() }),
}));
vi.mock("@/hooks/useCountry", () => ({ useCountry: () => null }));

describe("TripCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("can be reached and opened with the keyboard", async () => {
    const user = userEvent.setup();
    render(<TripCard id={7} title="Kyoto spring" destination="Kyoto, Japan" />);

    await user.tab();
    expect(screen.getByRole("link", { name: "Open Kyoto spring" })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(navigate).toHaveBeenCalledWith("/trip/7", expect.anything());
  });

  it("deletes instead of opening when Enter is pressed on the delete button", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<TripCard id={7} title="Kyoto spring" onDelete={onDelete} />);

    screen.getByRole("button", { name: "Delete Kyoto spring" }).focus();
    await user.keyboard("{Enter}");

    expect(onDelete).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
