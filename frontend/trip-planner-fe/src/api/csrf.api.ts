export async function getCsrfToken() {
  const response = await fetch(
    "http://localhost:8080/api/auth/csrf",
    {
      credentials: "include",
    },
  );

  return response.json();
}
