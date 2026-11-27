import { getCountries, getCountryCallingCode } from "libphonenumber-js";

const flagOf = (code) =>
  String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));

const names =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export const COUNTRIES = getCountries()
  .map((code) => {
    let dial = "";
    try {
      dial = getCountryCallingCode(code);
    } catch {
      dial = "";
    }
    return {
      code,
      name: names?.of(code) ?? code,
      dial,
      numeric: parseInt(dial, 10) || 1,
      flag: flagOf(code),
      toString() {
        return `+${this.dial}`;
      },
      valueOf() {
        return `+${this.dial}`;
      },
    };
  })
  .filter((c) => Boolean(c.dial))
  .sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code.toUpperCase(), c]));
const BY_DIAL = new Map(COUNTRIES.map((c) => [String(c.dial), c]));

// Navio key markets first: Cameroon (+237), Ivory Coast (+225), Nigeria, India, US, France, Senegal, Ghana, etc.
export const TOP_COUNTRY_CODES = [
  "CM",
  "CI",
  "NG",
  "IN",
  "US",
  "FR",
  "SN",
  "GH",
  "KE",
  "ZA",
  "GB",
  "CA",
  "AE",
];

export const DEFAULT_COUNTRY = "CM";

export const getCountry = (code) => {
  if (!code) return undefined;
  return BY_CODE.get(String(code).toUpperCase());
};

export const getCountryByDial = (dial) => {
  if (!dial) return undefined;
  const cleanDial = String(dial).replace(/^\+/, "").trim();
  return BY_DIAL.get(cleanDial);
};
