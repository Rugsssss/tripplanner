import { Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Login from "@/app/AuthPage/login";
import {
  AccountSettings,
  Admin,
  CreateTrip,
  EditProfile,
  Friends,
  Home,
  MyTrips,
  Notifications,
  preloadCommonPages,
  Privacy,
  Profile,
  PublicProfilePage,
  Register,
  TripView,
} from "./pages";

export default function AppRoutes() {
  useEffect(() => {
    preloadCommonPages();
  }, []);

  return (
    <BrowserRouter>
      {/* Pages load on demand (see pages.ts); nothing shows for the moment it takes. */}
      <Suspense fallback={null}>
        <Routes>
          {/* App entry point */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Authentication */}
          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />

          {/* Main application */}
          <Route path="/home" element={<Home />} />

          <Route path="/my-trips" element={<MyTrips />} />

          <Route path="/create-trip" element={<CreateTrip />} />

          <Route path="/trip/:id" element={<TripView />} />

          <Route path="/friends" element={<Friends />} />

          <Route path="/profile" element={<Profile />} />

          <Route path="/profile/:userId" element={<PublicProfilePage />} />

          <Route path="/notifications" element={<Notifications />} />

          <Route path="/admin" element={<Admin />} />

          <Route path="/profile/edit" element={<EditProfile />} />

          <Route path="/profile/privacy" element={<Privacy />} />

          <Route path="/profile/account-settings" element={<AccountSettings />} />

          {/* Unknown URLs */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
