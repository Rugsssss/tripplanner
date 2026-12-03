// Pages are code-split: each is downloaded the first time it's opened instead
// of shipping in one bundle. Login stays in the main bundle (see AppRoutes)
// because it's the entry point.

import { lazy } from "react";

// Exported so callers can fetch a page's code before navigating to it.
export const loadTripView = () => import("@/app/TripView/trip-view");
const loadHome = () => import("@/app/HomePage/home");
const loadMyTrips = () => import("@/app/MyTripsPage/my-trips");

export const Home = lazy(loadHome);
export const MyTrips = lazy(loadMyTrips);
export const TripView = lazy(loadTripView);
export const Register = lazy(() => import("@/app/AuthPage/register"));
export const Profile = lazy(() => import("@/app/ProfilePage/profile"));
export const CreateTrip = lazy(() => import("@/app/CreateTripPage/create-trip"));
export const Friends = lazy(() => import("@/app/FriendsPage/friends"));
export const EditProfile = lazy(() => import("@/app/EditProfilePage/editProfile"));
export const Privacy = lazy(() => import("@/app/PrivacyPage/privacy"));
export const AccountSettings = lazy(() => import("@/app/AccountSettingsPage/account-settings"));
export const Notifications = lazy(() => import("@/app/NotificationsPage/notifications"));
export const Admin = lazy(() => import("@/app/AdminPage/admin"));
export const PublicProfilePage = lazy(() => import("@/app/PublicProfilePage/public-profile"));

/**
 * Downloads the most-visited pages in the background once the browser is
 * idle, so moving between them doesn't flash an empty screen.
 */
export function preloadCommonPages() {
  const load = () => {
    void loadHome();
    void loadMyTrips();
    void loadTripView();
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(load, { timeout: 4000 });
  } else {
    setTimeout(load, 2000);
  }
}
