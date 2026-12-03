import { flagUrl, type CountryFacts } from "@/api/country.api";

/** Pill with the country's flag and name, for overlaying on trip photos. */
export default function CountryFlag({
  country,
  className = "",
}: {
  country: CountryFacts | null;
  className?: string;
}) {
  if (!country) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-brand-white/95 py-1 pl-1 pr-2.5 text-xs font-semibold text-brand-deep shadow-sm animate-in fade-in ${className}`}
    >
      <img
        src={flagUrl(country.code, 40)}
        srcSet={`${flagUrl(country.code, 80)} 2x`}
        alt=""
        className="h-4 w-6 rounded-[3px] object-cover ring-1 ring-black/10"
      />
      {country.name}
    </span>
  );
}
