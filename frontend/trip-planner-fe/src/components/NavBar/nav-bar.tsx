import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Bell,
  Home,
  MapPinned,
  Menu,
  Plane,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/useNotifications";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import UserAvatar from "../Avatar/user-avatar";

const navigation = [
  { label: "Home", to: "/home", icon: Home },
  { label: "My Trips", to: "/my-trips", icon: Plane },
  { label: "Friends", to: "/friends", icon: Users },
];

export default function NavBar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { count } = useNotifications();
  const { user } = useCurrentUser();

  const visibleNavigation =
    user?.role === "ADMIN"
      ? [...navigation, { label: "Admin", to: "/admin", icon: ShieldCheck }]
      : navigation;

  const isProfilePage = location.pathname.startsWith("/profile");
  const isNotificationsPage = location.pathname === "/notifications";

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <nav className="relative w-full">
      <div className="flex w-full items-center justify-between gap-6">
        <Link
          to="/home"
          onClick={closeMobileMenu}
          className="flex shrink-0 items-center gap-3"
        >
          <div className="grid size-11 place-items-center rounded-xl bg-brand-yellow text-brand-deep">
            <MapPinned className="size-5" />
          </div>

          <div>
            <p className="text-base font-semibold leading-tight text-brand-white">
              TripPlanner
            </p>
            <p className="mt-0.5 hidden text-xs text-brand-mint sm:block">
              Plan better, together.
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 md:flex">
          {visibleNavigation.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {({ isActive }) => (
                <Button
                  variant="ghost"
                  className={
                    isActive
                      ? "h-10 rounded-full bg-brand-mint px-5 text-brand-deep hover:bg-brand-mint hover:text-brand-deep"
                      : "h-10 rounded-full px-5 text-brand-white hover:bg-white/10 hover:text-brand-white"
                  }
                >
                  {item.label}
                </Button>
              )}
            </NavLink>
          ))}
        </div>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <Link to="/create-trip">
            <Button className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90">
              <Plus className="size-4" />
              New trip
            </Button>
          </Link>

          <NavLink to="/notifications">
            <Button
              variant="ghost"
              size="icon"
              className={
                isNotificationsPage
                  ? "relative size-11 rounded-full bg-brand-mint text-brand-deep hover:bg-brand-mint"
                  : "relative size-11 rounded-full border border-white/20 text-brand-white hover:bg-white/10 hover:text-brand-white"
              }
              aria-label="Notifications"
            >
              <Bell className="size-4" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand-danger px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </Button>
          </NavLink>

          <NavLink to="/profile">
            <Button
              variant="ghost"
              size="icon"
              className={
                isProfilePage
                  ? "size-11 rounded-full text-brand-deep hover:bg-brand-mint"
                  : "size-11 rounded-full text-brand-white hover:bg-white/10 hover:text-brand-white"
              }
              aria-label="Profile"
            >
              <UserAvatar
                avatar={user?.avatar}
                name={user?.name}
                className="size-10"
              />
            </Button>
          </NavLink>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen((current) => !current)}
          className="relative size-11 rounded-xl border border-white/15 text-brand-white hover:bg-white/10 hover:text-brand-white md:hidden"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          {!mobileMenuOpen && count > 0 && (
            <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-brand-coral" />
          )}
        </Button>
      </div>

      {mobileMenuOpen && (
        <div className="absolute left-0 right-0 top-[calc(100%+1rem)] z-50 overflow-hidden rounded-2xl border border-white/10 bg-brand-deep p-2 shadow-2xl md:hidden">
          <div className="space-y-1">
            {visibleNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={closeMobileMenu}
                  className={
                    isActive
                      ? "flex items-center gap-3 rounded-xl bg-brand-mint px-4 py-3 text-sm font-semibold text-brand-deep"
                      : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-brand-white transition hover:bg-white/10"
                  }
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}

            <Link
              to="/notifications"
              onClick={closeMobileMenu}
              className={
                isNotificationsPage
                  ? "flex items-center gap-3 rounded-xl bg-brand-mint px-4 py-3 text-sm font-semibold text-brand-deep"
                  : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-brand-white transition hover:bg-white/10"
              }
            >
              <Bell className="size-4" />
              Notifications
              {count > 0 && (
                <span className="ml-auto rounded-full bg-brand-danger px-2 py-0.5 text-xs font-semibold text-white">
                  {count}
                </span>
              )}
            </Link>
          </div>

          <div className="my-2 h-px bg-white/10" />

          <Link
            to="/create-trip"
            onClick={closeMobileMenu}
            className="flex items-center gap-3 rounded-xl bg-brand-yellow px-4 py-3 text-sm font-semibold text-brand-deep transition hover:bg-brand-yellow/90"
          >
            <Plus className="size-4" />
            New trip
          </Link>

          <Link
            to="/profile"
            onClick={closeMobileMenu}
            className={
              isProfilePage
                ? "mt-1 flex items-center gap-3 rounded-xl bg-brand-mint px-4 py-3 text-sm font-semibold text-brand-deep"
                : "mt-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-brand-white transition hover:bg-white/10"
            }
          >
            {/* <UserRound className="size-4" /> */}
            <UserAvatar
              avatar={user?.avatar}
              name={user?.name}
              className="size-6"
            />
          </Link>
        </div>
      )}
    </nav>
  );
}
