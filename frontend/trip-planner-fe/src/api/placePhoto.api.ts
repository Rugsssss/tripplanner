// Finds photos of places from their Wikipedia articles.
//
// findPlacePhoto: one large photo for a trip destination. Country articles
// usually lead with a flag or map, so those are skipped in favour of the
// first real photo in the same article.
//
// findPlaceThumbnails: small photos for many places at once (AI
// suggestions), up to 50 per request.
//
// Results are cached in localStorage so each browser asks Wikipedia about a
// place once.

const API = "https://en.wikipedia.org/w/api.php";
const CACHE_PREFIX = "trip-photo:v1:";
const NOT_A_PHOTO =
  /flag|map|locator|location|coat_of_arms|emblem|seal|logo|icon|symbol|orthographic|\.svg$|\.gif$/i;

interface WikiPage {
  title: string;
  missing?: boolean;
  pageprops?: { disambiguation?: string };
  pageimage?: string;
  thumbnail?: { source: string };
  images?: { title: string }[];
}

interface WikiResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: WikiPage[];
  };
}

const pending = new Map<string, Promise<string | null>>();

/** Cached result: a URL, null for "no photo", or undefined if never looked up. */
export function getCachedPlacePhoto(
  destination: string,
): string | null | undefined {
  try {
    const value = localStorage.getItem(
      CACHE_PREFIX + destination.toLowerCase(),
    );
    return value === null ? undefined : value || null;
  } catch {
    return undefined;
  }
}

export function findPlacePhoto(destination: string): Promise<string | null> {
  const key = destination.toLowerCase();
  let request = pending.get(key);

  if (!request) {
    request = lookup(destination).then((url) => {
      try {
        localStorage.setItem(CACHE_PREFIX + key, url ?? "");
      } catch {
        // Storage full or blocked: the in-memory cache still dedupes.
      }
      return url;
    });
    // Network failures aren't cached, so the next page load retries.
    request.catch(() => pending.delete(key));
    pending.set(key, request);
  }

  return request;
}

// "Kyoto, Japan" -> try "Kyoto, Japan", then "Kyoto", then "Japan".
export function candidateTitles(destination: string) {
  const parts = destination
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return [
    ...new Set([destination.trim(), parts[0], parts[parts.length - 1]]),
  ].filter(Boolean);
}

export function pickPhoto(
  destination: string,
  data: WikiResponse,
): string | null {
  const query = data.query;
  if (!query?.pages) return null;

  for (const name of candidateTitles(destination)) {
    const page = findPage(query, name);
    if (!page || page.missing || page.pageprops?.disambiguation !== undefined)
      continue;

    if (page.thumbnail && page.pageimage && !NOT_A_PHOTO.test(page.pageimage)) {
      return page.thumbnail.source;
    }

    const file = page.images?.find(
      (image) =>
        /\.jpe?g$/i.test(image.title) && !NOT_A_PHOTO.test(image.title),
    );
    if (file) {
      const name = encodeURIComponent(file.title.replace(/^File:/, ""));
      return `https://en.wikipedia.org/wiki/Special:FilePath/${name}?width=1200`;
    }
  }

  return null;
}

// Follows Wikipedia's title normalisation and redirects to the page itself.
function findPage(query: NonNullable<WikiResponse["query"]>, title: string) {
  for (const step of [query.normalized, query.redirects]) {
    title = step?.find((entry) => entry.from === title)?.to ?? title;
  }
  return query.pages?.find((page) => page.title === title);
}

async function lookup(destination: string) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    origin: "*",
    redirects: "1",
    titles: candidateTitles(destination).join("|"),
    prop: "pageimages|images|pageprops",
    piprop: "thumbnail|name",
    pithumbsize: "1200",
    imlimit: "max",
    ppprop: "disambiguation",
  });

  const response = await fetch(`${API}?${params}`);
  if (!response.ok)
    throw new Error(`Wikipedia lookup failed: ${response.status}`);
  return pickPhoto(destination, await response.json());
}

// --- Thumbnails for many places at once ------------------------------------

const THUMB_CACHE_PREFIX = "place-thumb:v1:";
const TITLES_PER_REQUEST = 50; // Wikipedia's limit

/** Thumbnail URL per title, or null for no usable photo (disambiguation, flag, logo...). */
export function pickThumbnails(
  titles: string[],
  data: WikiResponse,
): Record<string, string | null> {
  const result: Record<string, string | null> = {};
  for (const title of titles) {
    const page = data.query && findPage(data.query, title);
    const usable =
      page &&
      !page.missing &&
      page.pageprops?.disambiguation === undefined &&
      page.thumbnail &&
      page.pageimage &&
      !NOT_A_PHOTO.test(page.pageimage);
    result[title] = usable ? page.thumbnail!.source : null;
  }
  return result;
}

export async function findPlaceThumbnails(
  titles: string[],
): Promise<Record<string, string | null>> {
  const result: Record<string, string | null> = {};
  const toFetch: string[] = [];

  for (const title of new Set(titles.map((t) => t.trim()))) {
    // "|" separates titles in the API, and no article title contains it.
    if (!title || title.includes("|")) continue;
    let cached: string | null = null;
    try {
      cached = localStorage.getItem(THUMB_CACHE_PREFIX + title);
    } catch {
      // Storage blocked: just fetch.
    }
    if (cached === null) toFetch.push(title);
    else result[title] = cached || null;
  }

  for (let i = 0; i < toFetch.length; i += TITLES_PER_REQUEST) {
    const batch = toFetch.slice(i, i + TITLES_PER_REQUEST);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      origin: "*",
      redirects: "1",
      titles: batch.join("|"),
      prop: "pageimages|pageprops",
      piprop: "thumbnail|name",
      pithumbsize: "400",
      pilimit: "max",
      ppprop: "disambiguation",
    });

    try {
      const response = await fetch(`${API}?${params}`);
      if (!response.ok) continue; // Not cached, so a later visit retries.
      const found = pickThumbnails(batch, await response.json());
      for (const [title, url] of Object.entries(found)) {
        result[title] = url;
        try {
          localStorage.setItem(THUMB_CACHE_PREFIX + title, url ?? "");
        } catch {
          // Best effort.
        }
      }
    } catch {
      // Network error: show these without photos this time.
    }
  }

  return result;
}
