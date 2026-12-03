import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DateInput from "./date-input";

// Holds the ISO value like a real form does, so calendar picks flow back in.
function StatefulDateInput({
  initial = "",
  min,
  max,
}: {
  initial?: string;
  min?: string;
  max?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DateInput value={value} onChange={setValue} min={min} max={max} />
      <output aria-label="iso value">{value}</output>
    </>
  );
}

const textbox = () => screen.getByPlaceholderText("DD/MM/YYYY");

describe("DateInput", () => {
  it("shows an ISO value as DD/MM/YYYY", () => {
    render(<StatefulDateInput initial="2027-01-05" />);

    expect(textbox()).toHaveValue("05/01/2027");
  });

  it("adds the slashes while typing and reports the ISO date", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateInput value="" onChange={onChange} />);

    await user.type(textbox(), "05012027");

    expect(textbox()).toHaveValue("05/01/2027");
    expect(onChange).toHaveBeenLastCalledWith("2027-01-05");
  });

  it("keeps the rest of DD/MM/YYYY showing while typing", async () => {
    const user = userEvent.setup();
    const { container } = render(<StatefulDateInput />);
    // CSS draws data-rest in grey after the typed text
    const guide = () => container.querySelector('[data-slot="date-guide"]');

    expect(guide()).toHaveAttribute("data-rest", "DD/MM/YYYY");

    await user.type(textbox(), "050");
    expect(textbox()).toHaveValue("05/0");
    expect(guide()).toHaveAttribute("data-rest", "M/YYYY");

    await user.type(textbox(), "12027");
    expect(guide()).toHaveAttribute("data-rest", "");
  });

  it("stops the year at four digits", async () => {
    const user = userEvent.setup();
    render(<StatefulDateInput />);

    await user.type(textbox(), "0501202766");

    expect(textbox()).toHaveValue("05/01/2027");
    expect(screen.getByLabelText("iso value")).toHaveTextContent("2027-01-05");
  });

  it.each([
    ["an unfinished date", "0501"],
    ["a day the month doesn't have", "31022027"],
  ])("rejects %s", async (_, typed) => {
    const user = userEvent.setup();
    render(<StatefulDateInput />);

    await user.type(textbox(), typed);

    expect(screen.getByLabelText("iso value")).toHaveTextContent("");
    expect(textbox()).toBeInvalid();
    expect((textbox() as HTMLInputElement).validationMessage).toBe(
      "Enter the date as DD/MM/YYYY"
    );
  });

  it("names the allowed range when the date is outside it", async () => {
    const user = userEvent.setup();
    render(<StatefulDateInput min="2027-01-01" max="2027-01-20" />);

    await user.type(textbox(), "21012027");

    expect(textbox()).toBeInvalid();
    expect((textbox() as HTMLInputElement).validationMessage).toBe(
      "Pick a date between 1 Jan 2027 and 20 Jan 2027"
    );
  });

  it("accepts the first and last allowed days", async () => {
    const user = userEvent.setup();
    render(<StatefulDateInput min="2027-01-01" max="2027-01-20" />);

    await user.type(textbox(), "01012027");
    expect(textbox()).toBeValid();

    await user.clear(textbox());
    await user.type(textbox(), "20012027");
    expect(textbox()).toBeValid();
  });

  it("shows a date picked from the calendar as DD/MM/YYYY", () => {
    const { container } = render(
      <StatefulDateInput min="2027-01-01" max="2027-01-20" />
    );
    const picker = container.querySelector('input[type="date"]')!;

    expect(picker).toHaveAttribute("min", "2027-01-01");
    expect(picker).toHaveAttribute("max", "2027-01-20");

    fireEvent.change(picker, { target: { value: "2027-01-07" } });

    expect(textbox()).toHaveValue("07/01/2027");
  });
});
