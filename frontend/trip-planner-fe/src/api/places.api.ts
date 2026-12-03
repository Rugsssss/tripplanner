const PHOTON_URL = "https://photon.komoot.io/api";

export interface PlaceSuggestion {
  id: string;
  name: string;
  label: string;
  category: string;
  city?: string;
  country?: string;
  lat: number;
  lng: number;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export async function searchPlaces(
  query: string,
  destination?: string,
  limit = 6
): Promise<PlaceSuggestion[]> {
  const term = query.trim();
  if (term.length < 2) return [];

  const q = destination?.trim() ? `${term}, ${destination.trim()}` : term;
  const params = new URLSearchParams({
    q,
    limit: String(limit),
    lang: "en",
  });

  const response = await fetch(`${PHOTON_URL}?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Place search failed with status ${response.status}`);
  }

  const data = (await response.json()) as PhotonResponse;
  const suggestions: PlaceSuggestion[] = [];

  for (const [index, feature] of (data.features ?? []).entries()) {
    const properties = feature.properties ?? {};
    const coordinates = feature.geometry?.coordinates;
    const name = properties.name?.trim();

    if (!name || !coordinates) continue;

    const [lng, lat] = coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const locationParts = [
      properties.street,
      properties.district,
      properties.city,
      properties.state,
      properties.country,
    ].filter((part): part is string => Boolean(part));

    suggestions.push({
      id: `${properties.osm_type ?? "place"}-${properties.osm_id ?? index}`,
      name,
      label: Array.from(new Set([name, ...locationParts])).join(", "),
      category: categoryFromPhoton(properties.osm_key, properties.osm_value),
      ...(properties.city ? { city: properties.city } : {}),
      ...(properties.country ? { country: properties.country } : {}),
      lat,
      lng,
    });
  }

  return suggestions;
}

function categoryFromPhoton(osmKey?: string, osmValue?: string): string {
  const value = `${osmKey ?? ""} ${osmValue ?? ""}`.toLowerCase();

  if (/restaurant|cafe|fast_food|food|bar|pub/.test(value)) return "Food & Drink";
  if (/museum|gallery|attraction|theme_park|viewpoint|zoo|aquarium/.test(value)) {
    return "Attraction";
  }
  if (/hotel|hostel|guest_house|motel/.test(value)) return "Accommodation";
  if (/airport|station|bus|ferry|transport|railway/.test(value)) return "Transport";
  if (/shop|mall|market/.test(value)) return "Shopping";
  if (/park|garden|beach|natural/.test(value)) return "Outdoor";

  return "Activity";
}

// --- Destination check -----------------------------------------------------
// Used when creating a trip to catch destinations that don't exist (typos,
// made-up places). Photon fuzzy-matches, so a typo like "Tokioo" comes back
// as Tokyo; we only call the destination real when a result's name matches
// what was typed, and offer the fuzzy matches as suggestions otherwise.

const DESTINATION_LAYERS = [
  "city",
  "country",
  "state",
  "county",
  "locality",
  "district",
];

export interface DestinationCheck {
  valid: boolean;
  suggestions: string[];
}

const simplify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export function judgeDestination(
  destination: string,
  features: PhotonFeature[],
): DestinationCheck {
  const parts = destination.split(",").map(simplify).filter(Boolean);
  const place = parts[0] ?? "";
  const region = parts.length > 1 ? parts[parts.length - 1] : null;

  const valid = features.some(({ properties = {} }) => {
    if (!properties.name || simplify(properties.name) !== place) return false;
    if (!region) return true;
    return [properties.country, properties.state, properties.county, properties.city]
      .filter((part): part is string => Boolean(part))
      .some((part) => simplify(part) === region);
  });

  const suggestions = Array.from(
    new Set(
      features
        .map(({ properties = {} }) =>
          [properties.name, properties.type === "country" ? null : properties.country]
            .filter(Boolean)
            .join(", "),
        )
        .filter(Boolean),
    ),
  ).slice(0, 3);

  return { valid, suggestions };
}

export async function checkDestination(
  destination: string,
): Promise<DestinationCheck> {
  const params = new URLSearchParams({ q: destination.trim(), limit: "6", lang: "en" });
  for (const layer of DESTINATION_LAYERS) params.append("layer", layer);

  const response = await fetch(`${PHOTON_URL}?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Destination check failed with status ${response.status}`);
  }

  const data = (await response.json()) as PhotonResponse;
  return judgeDestination(destination, data.features ?? []);
}
