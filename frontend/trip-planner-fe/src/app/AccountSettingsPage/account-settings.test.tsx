import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AccountSettings from "./account-settings";
import * as authApi from "@/api/auth.api";

vi.mock("@/api/auth.api");

// The nav bar loads its own data, which these tests don't need.
vi.mock("@/layouts/main-layout", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const mockedGetCurrentUser = vi.mocked(authApi.getCurrentUser);
const mockedDeleteAccount = vi.mocked(authApi.deleteAccount);

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountSettings />
    </MemoryRouter>
  );
}

async function openDeleteDialog() {
  await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
  return screen.findByRole("alertdialog");
}

describe("AccountSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("location", { href: "/profile/account-settings" });

    mockedGetCurrentUser.mockResolvedValue({
      id: 1,
      name: "Ava Lee",
      email: "ava@example.com",
      createdAt: "2026-10-19T09:00:00",
      role: "USER",
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks for confirmation, deletes the account and goes to the login page", async () => {
    mockedDeleteAccount.mockResolvedValue(undefined);
    renderPage();

    const dialog = await openDeleteDialog();
    expect(dialog).toHaveTextContent("Delete your account?");
    expect(mockedDeleteAccount).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));

    expect(mockedDeleteAccount).toHaveBeenCalledTimes(1);
    expect(window.location.href).toBe("/login");
  });

  it("shows the error and stays on the page when deleting fails", async () => {
    mockedDeleteAccount.mockRejectedValue(new Error("Something went wrong"));
    renderPage();

    await openDeleteDialog();
    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(window.location.href).toBe("/profile/account-settings");
  });

  it("does nothing when the dialog is cancelled", async () => {
    renderPage();

    await openDeleteDialog();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(mockedDeleteAccount).not.toHaveBeenCalled();
    expect(window.location.href).toBe("/profile/account-settings");
  });
});
