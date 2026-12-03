import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import NavBar from "@/components/NavBar/nav-bar";
import type { TripPageState } from "@/utils/open-trip";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

interface Props {
  children: ReactNode;
}

export default function MainLayout({ children }: Props) {
  const heroArrival = Boolean(
    (useLocation().state as TripPageState | null)?.heroImage,
  );
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
      function handleScroll() {
        setShowBackToTop(
          window.scrollY > 500,
        );
      }

      window.addEventListener(
        "scroll",
        handleScroll,
      );

      return () =>
        window.removeEventListener(
          "scroll",
          handleScroll,
        );
  }, []);

  function handleBackToTop() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <div className="min-h-dvh w-full bg-brand-mint">
      <header
        className="
          sticky
          top-0
          z-50
          w-full
          border-b
          border-white/10
          bg-brand-deep
        "
      >
        <div
          className="
            mx-auto
            w-full
            max-w-[1900px]
            px-5
            py-4
            sm:px-8
            sm:py-5
            lg:px-10
            2xl:px-14
          "
        >
          <NavBar />
        </div>
      </header>

      <main
        className="
          mx-auto
          w-full
          max-w-[1900px]
          px-5
          py-8
          sm:px-8
          lg:px-10
          lg:py-10
          2xl:px-14
          2xl:py-12
        "
      >
        <div className={heroArrival ? undefined : "page-enter"}>{children}</div>
      </main>
      {showBackToTop && (
        <button
          type="button"
          onClick={handleBackToTop}
          disabled={!showBackToTop}
          aria-label="Back to top"
          className="
            fixed
            bottom-6
            right-6
            z-[999]
            flex
            size-14
            items-center
            justify-center
            rounded-full
            bg-brand-teal
            text-white
            shadow-lg
            transition-[translate,background-color]
            duration-300
            hover:-translate-y-1
            hover:bg-brand-teal-hover
            disabled:cursor-not-allowed
            disabled:bg-brand-teal/30
            disabled:text-white/40
            disabled:hover:translate-y-0
          "
        >
          <ChevronUp className="size-6" />
        </button>
      )}
      
    </div>
  );
}
