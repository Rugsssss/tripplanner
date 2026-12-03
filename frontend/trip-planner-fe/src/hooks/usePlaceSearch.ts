import { useEffect, useState } from "react";
import { searchPlaces, type PlaceSuggestion } from "@/api/places.api";

const NO_RESULTS: PlaceSuggestion[] = [];

export function usePlaceSearch(
  term: string,
  destination?: string,
  debounceMs = 300
) {
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clean = term.trim();
  const tooShort = clean.length < 2;

  useEffect(() => {
    if (tooShort) return;

    let active = true;

    const handle = window.setTimeout(async () => {
      setLoading(true);

      try {
        const data = await searchPlaces(clean, destination);
        if (!active) return;
        setResults(data);
        setError(null);
      } catch {
        if (!active) return;
        setResults([]);
        setError("Place suggestions are unavailable right now. You can still type your own details.");
      } finally {
        if (active) setLoading(false);
      }
    }, debounceMs);

    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [clean, tooShort, destination, debounceMs]);

  // Too short to search: show no suggestions rather than the last search's.
  if (tooShort) {
    return { results: NO_RESULTS, loading: false, error: null };
  }

  return { results, loading, error };
}
