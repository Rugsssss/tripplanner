const destinationImages = [
  {
    keywords: ["japan", "tokyo", "kyoto", "osaka"],
    url: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["paris", "france"],
    url: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["sydney", "australia"],
    url: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["bali", "indonesia"],
    url: "https://images.unsplash.com/photo-1533669955142-6a73332af4db?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["thailand", "bangkok"],
    url: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["melbourne"],
    url: "https://images.unsplash.com/photo-1514395462725-fb4566210144?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["korea", "seoul"],
    url: "https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=1200&q=80",
  },
  {
    keywords: ["europe"],
    url: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=1200&q=80",
  },
];

export const DEFAULT_TRIP_IMAGE =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80";

export function getTripImage(
  destination?: string | null,
  title?: string | null,
) {
  const searchText = `${destination ?? ""} ${title ?? ""}`.toLowerCase();

  const match = destinationImages.find((item) =>
    item.keywords.some((keyword) => searchText.includes(keyword)),
  );

  return match?.url ?? DEFAULT_TRIP_IMAGE;
}
