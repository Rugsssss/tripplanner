import { apiDelete, apiGet, apiPost, apiPut } from "./http";
import type { CurrentUser } from "@/types/user";

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export function login(email: string, password: string) {
  return apiPost<CurrentUser>("/api/auth/login", {
    email,
    password,
  });
}

export function register({ name, email, password }: RegisterInput) {
  return apiPost<CurrentUser>("/api/auth/register", {
    name,
    email,
    password,
  });
}

export function getCurrentUser() {
  return apiGet<CurrentUser>("/api/auth/me");
}

// Keep this alias in case other components import getMe()
export function getMe() {
  return getCurrentUser();
}
export function logout() {
  return apiPost("/api/auth/logout", {});
}

export function updateProfile(data: {
  name: string;
  email: string;
  password?: string;
  avatar?: string;
}) {
  return apiPut<CurrentUser>(
    "/api/auth/me",
    data
  );
}

export function deleteAccount() {
  return apiDelete("/api/auth/me");
}
