import { getCsrfToken } from "./csrf.api";

export async function emailTravelWrapped() {
  const csrf =
    await getCsrfToken();

  const response = await fetch(
    "http://localhost:8080/api/email/travel-wrapped",
    {
      method: "POST",
      credentials: "include",
      headers: {
        "X-CSRF-TOKEN": csrf.token,
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      "Failed to send Travel Wrapped email",
    );
  }

  return response.text();
}