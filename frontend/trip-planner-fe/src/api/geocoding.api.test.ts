import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { geocode, getCachedCoordinates } from "./geocoding.api";

function mockFetchJson(body: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 503,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("geocode", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns coordinates for the first Nominatim result", async () => {
    const fetchMock = mockFetchJson([{ lat: "35.7148", lon: "139.7967" }]);

    await expect(geocode("Senso-ji, Tokyo")).resolves.toEqual({
      lat: 35.7148,
      lng: 139.7967,
    });
    expect(fetchMock.mock.calls[0][0]).toContain("q=Senso-ji%2C+Tokyo");
  });

  it("caches results so the same place isn't requested twice", async () => {
    const fetchMock = mockFetchJson([{ lat: "1", lon: "2" }]);

    await geocode("Shibuya");
    await geocode("  shibuya ");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getCachedCoordinates("Shibuya")).toEqual({ lat: 1, lng: 2 });
  });

  it("caches places that can't be found as null", async () => {
    const fetchMock = mockFetchJson([]);

    await expect(geocode("Nowhere at all")).resolves.toBeNull();
    await expect(geocode("Nowhere at all")).resolves.toBeNull();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getCachedCoordinates("Nowhere at all")).toBeNull();
  });

  it("throws on a failed response without caching it", async () => {
    mockFetchJson(null, false);

    await expect(geocode("Tokyo")).rejects.toThrow("503");
    expect(getCachedCoordinates("Tokyo")).toBeUndefined();
  });
});
