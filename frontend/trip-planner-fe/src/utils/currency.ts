export const BASE_CURRENCY = "AUD";

// Everything the backend can convert to AUD (the Frankfurter API's list),
// AUD first and the rest alphabetical.
export const CURRENCIES = [
  "AUD",
  "BRL",
  "CAD",
  "CHF",
  "CNY",
  "CZK",
  "DKK",
  "EUR",
  "GBP",
  "HKD",
  "HUF",
  "IDR",
  "ILS",
  "INR",
  "ISK",
  "JPY",
  "KRW",
  "MXN",
  "MYR",
  "NOK",
  "NZD",
  "PHP",
  "PLN",
  "RON",
  "SEK",
  "SGD",
  "THB",
  "TRY",
  "USD",
  "ZAR",
];

// Countries whose currency is in the list above, so a trip's expense form
// can start in the local currency ("Tokyo, Japan" -> JPY).
const CURRENCY_BY_COUNTRY: Record<string, string> = {
  AU: "AUD",
  BR: "BRL",
  CA: "CAD",
  CH: "CHF",
  LI: "CHF",
  CN: "CNY",
  CZ: "CZK",
  DK: "DKK",
  GB: "GBP",
  HK: "HKD",
  HU: "HUF",
  ID: "IDR",
  IL: "ILS",
  IN: "INR",
  IS: "ISK",
  JP: "JPY",
  KR: "KRW",
  MX: "MXN",
  MY: "MYR",
  NO: "NOK",
  NZ: "NZD",
  PH: "PHP",
  PL: "PLN",
  RO: "RON",
  SE: "SEK",
  SG: "SGD",
  TH: "THB",
  TR: "TRY",
  US: "USD",
  ZA: "ZAR",
  // euro area, plus the microstates that use the euro
  AT: "EUR",
  BE: "EUR",
  BG: "EUR",
  CY: "EUR",
  DE: "EUR",
  EE: "EUR",
  ES: "EUR",
  FI: "EUR",
  FR: "EUR",
  GR: "EUR",
  HR: "EUR",
  IE: "EUR",
  IT: "EUR",
  LT: "EUR",
  LU: "EUR",
  LV: "EUR",
  MT: "EUR",
  NL: "EUR",
  PT: "EUR",
  SI: "EUR",
  SK: "EUR",
  AD: "EUR",
  MC: "EUR",
  ME: "EUR",
  SM: "EUR",
  VA: "EUR",
};

// "JP" -> "JPY"; undefined when the backend can't convert that country's money
export function currencyForCountry(countryCode?: string | null) {
  return countryCode ? CURRENCY_BY_COUNTRY[countryCode] : undefined;
}

const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });

// "JPY" -> "Japanese Yen"
export function currencyName(code: string) {
  return currencyNames.of(code) ?? code;
}

// formatMoney(3000, "JPY") -> "¥3,000", formatMoney(27.16) -> "$27.16"
export function formatMoney(amount: number, currency = BASE_CURRENCY) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(Number(amount));
}

// AUD per 1 unit of another currency, e.g. 0.0090538 -> "$0.00905"
export function formatRate(rate: number) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: BASE_CURRENCY,
    currencyDisplay: "narrowSymbol",
    maximumSignificantDigits: 3,
  }).format(Number(rate));
}
