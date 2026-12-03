export function globalTourKey(storageKey: string) {
  // Each existing tour key ends with the authenticated user ID.
  return `tripplanner-hide-guides-${storageKey.split("-").at(-1)}`;
}

export function shouldShowTour(userId: number | undefined, storageKey: string) {
  return Boolean(userId) &&
    localStorage.getItem(storageKey) !== "true" &&
    localStorage.getItem(globalTourKey(storageKey)) !== "true";
}
