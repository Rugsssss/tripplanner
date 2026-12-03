import { describe, expect, it } from "vitest";

import { candidateTitles, pickPhoto, pickThumbnails } from "./placePhoto.api";

describe("pickPhoto", () => {
  it("tries the full name, then the city, then the country", () => {
    expect(candidateTitles("Kyoto, Japan")).toEqual(["Kyoto, Japan", "Kyoto", "Japan"]);
    expect(candidateTitles(" Rome ")).toEqual(["Rome"]);
  });

  it("uses the lead image when it is a photo", () => {
    const url = pickPhoto("Rome", {
      query: {
        pages: [
          { title: "Rome", pageimage: "Trevi_Fountain.jpg", thumbnail: { source: "trevi" } },
        ],
      },
    });
    expect(url).toBe("trevi");
  });

  it("skips flags for the first real photo, following redirects", () => {
    const url = pickPhoto("france", {
      query: {
        normalized: [{ from: "france", to: "France" }],
        pages: [
          {
            title: "France",
            pageimage: "Flag_of_France.svg",
            thumbnail: { source: "flag" },
            images: [
              { title: "File:Coat_of_arms_of_France.jpg" },
              { title: "File:France_location_map.jpg" },
              { title: "File:Eiffel Tower.jpg" },
            ],
          },
        ],
      },
    });
    expect(url).toBe(
      "https://en.wikipedia.org/wiki/Special:FilePath/Eiffel%20Tower.jpg?width=1200",
    );
  });

  it("falls through missing and disambiguation pages to the country", () => {
    const url = pickPhoto("Springfield, Australia", {
      query: {
        pages: [
          { title: "Springfield, Australia", missing: true },
          { title: "Springfield", pageprops: { disambiguation: "" } },
          { title: "Australia", pageimage: "Sydney.jpg", thumbnail: { source: "sydney" } },
        ],
      },
    });
    expect(url).toBe("sydney");
  });
});

describe("pickThumbnails", () => {
  it("maps each requested title to its photo, following redirects", () => {
    const thumbs = pickThumbnails(["Kinkaku-ji", "Golden Pavilion", "Moran", "Nowhere", "Japan"], {
      query: {
        redirects: [{ from: "Golden Pavilion", to: "Kinkaku-ji" }],
        pages: [
          { title: "Kinkaku-ji", pageimage: "Kinkaku-ji_2.jpg", thumbnail: { source: "kinkaku" } },
          { title: "Moran", pageprops: { disambiguation: "" }, pageimage: "x.jpg", thumbnail: { source: "x" } },
          { title: "Nowhere", missing: true },
          { title: "Japan", pageimage: "Flag_of_Japan.svg", thumbnail: { source: "flag" } },
        ],
      },
    });

    expect(thumbs).toEqual({
      "Kinkaku-ji": "kinkaku",
      "Golden Pavilion": "kinkaku",
      Moran: null,
      Nowhere: null,
      Japan: null,
    });
  });
});
