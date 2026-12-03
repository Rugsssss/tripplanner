// Works out which country a trip destination is in, and returns a few facts
// about it for the trip cards.
//
// Facts come from src/data/countries.json, a one-off export from Wikidata
// (capital, population, area, driving side, highest point, calling code),
// so no request is needed for them. The country itself is matched by name
// from the destination ("Kyoto, Japan" -> JP); only destinations that don't
// name a country ("Kyoto") are sent to OpenStreetMap's Nominatim, queued at
// one request per second per its usage policy and cached in localStorage.

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const CACHE_KEY = "tripplanner.country.v1";
const NOMINATIM_GAP_MS = 1100;

export interface CountryFacts {
  code: string;
  name: string;
  capital?: string;
  population?: number;
  area?: number;
  drives?: string;
  highest?: string;
  highestM?: number;
  callingCode?: string;
}

type CountryData = Record<string, Omit<CountryFacts, "code" | "name">>;

// Names Intl.DisplayNames doesn't produce but people type.
const ALIASES: Record<string, string> = {
  usa: "US",
  "united states of america": "US",
  america: "US",
  uk: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "great britain": "GB",
  "northern ireland": "GB",
  holland: "NL",
  "the netherlands": "NL",
  korea: "KR",
  "republic of korea": "KR",
  turkey: "TR",
  "czech republic": "CZ",
  uae: "AE",
  "ivory coast": "CI",
  burma: "MM",
  myanmar: "MM",
  "cote d'ivoire": "CI",
  "côte d'ivoire": "CI",
  swaziland: "SZ",
  "cape verde": "CV",
  "east timor": "TL",
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

let dataRequest: Promise<{ data: CountryData; byName: Map<string, string> }>;

function loadData() {
  dataRequest ??= import("@/data/countries.json").then(({ default: data }) => {
    const byName = new Map(Object.entries(ALIASES));
    for (const code of Object.keys(data)) {
      const name = regionNames.of(code);
      if (name) byName.set(name.toLowerCase(), code);
    }
    return { data: data as CountryData, byName };
  });
  return dataRequest;
}

function readCache(): Record<string, string | null> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeCache(key: string, code: string | null) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...readCache(), [key]: code }),
    );
  } catch {
    // Best effort.
  }
}

// Matches the destination's comma-separated parts against country names,
// last part first ("Paris, France" -> "France").
export function matchCountryName(
  destination: string,
  byName: Map<string, string>,
) {
  const parts = destination.split(",").map((part) => part.trim().toLowerCase());
  for (const part of parts.reverse()) {
    const code = byName.get(part);
    if (code) return code;
  }
  return null;
}

let nominatimQueue = Promise.resolve();

function geocodeCountry(destination: string): Promise<string | null> {
  const request = nominatimQueue.then(async () => {
    const params = new URLSearchParams({
      q: destination,
      format: "json",
      limit: "1",
      addressdetails: "1",
      "accept-language": "en",
    });
    const response = await fetch(`${NOMINATIM_URL}?${params}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Nominatim failed: ${response.status}`);
    const [first] = (await response.json()) as {
      address?: { country_code?: string };
    }[];
    return first?.address?.country_code?.toUpperCase() ?? null;
  });

  nominatimQueue = request.then(
    () => wait(NOMINATIM_GAP_MS),
    () => wait(NOMINATIM_GAP_MS),
  );
  return request;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const pending = new Map<string, Promise<CountryFacts | null>>();

export function findCountry(destination: string): Promise<CountryFacts | null> {
  const key = destination.trim().toLowerCase();
  let request = pending.get(key);

  if (!request) {
    request = (async () => {
      const { data, byName } = await loadData();
      const cache = readCache();

      let code = matchCountryName(destination, byName);
      if (!code && key in cache) code = cache[key];
      else if (!code) {
        code = await geocodeCountry(destination);
        writeCache(key, code);
      }

      if (!code || !data[code]) return null;
      return { code, name: regionNames.of(code) ?? code, ...data[code] };
    })();
    request.catch(() => pending.delete(key));
    pending.set(key, request);
  }

  return request;
}

export function flagUrl(code: string, width: 40 | 80 | 160 = 80) {
  return `https://flagcdn.com/w${width}/${code.toLowerCase()}.png`;
}

/** Short, card-sized facts, most interesting first. */
export function funFacts(country: CountryFacts): string[] {
  const facts: string[] = [];
  const number = new Intl.NumberFormat("en");
  const compact = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  if (country.highest && country.highestM) {
    facts.push(
      `Highest point: ${country.highest} (${number.format(country.highestM)} m)`,
    );
  }
  if (country.drives) facts.push(`Cars drive on the ${country.drives}`);
  if (country.population) {
    facts.push(`Home to ${compact.format(country.population)} people`);
  }
  if (country.capital) facts.push(`Capital: ${country.capital}`);
  if (country.area) facts.push(`${number.format(country.area)} km² in area`);
  if (country.callingCode) facts.push(`Dialling code ${country.callingCode}`);

  return facts;
}
