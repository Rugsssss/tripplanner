import type { Achievement } from "@/types/achievements";
import type { ProfileStats } from "@/api/profile.api";

export function calculateAchievements(stats: ProfileStats): Achievement[] {
  const trips = stats.completedTrips;
  return [
    { id: "first-trip", title: "First Adventure", description: "Complete your first trip", icon: "✈️", unlocked: trips >= 1 },
    { id: "travel-bug", title: "Travel Bug", description: "Complete 5 trips", icon: "🎒", unlocked: trips >= 5 },
    { id: "master-planner", title: "Master Planner", description: "Complete 10 trips", icon: "📅", unlocked: trips >= 10 },
    { id: "explorer", title: "Explorer", description: "Visit 3 different destinations", icon: "🗺️", unlocked: stats.destinations >= 3 },
    { id: "city-hopper", title: "City Hopper", description: "Visit 5 different destinations", icon: "🏙️", unlocked: stats.destinations >= 5 },
    { id: "weekend-warrior", title: "Weekend Warrior", description: "Travel on 10 weekend days", icon: "🏖️", unlocked: stats.weekendDaysTravelled >= 10 },
    { id: "long-haul", title: "Seasoned Traveller", description: "Spend 30 days on completed trips", icon: "🌍", unlocked: stats.daysTravelled >= 30 },
  ];
}
