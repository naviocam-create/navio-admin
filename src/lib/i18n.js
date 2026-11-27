export const LANGUAGES = [
  { code: "en", label: "English", short: "EN", flag: "🇬🇧", dir: "ltr" },
  { code: "fr", label: "Français", short: "FR", flag: "🇫🇷", dir: "ltr" },
];

export const DEFAULT_LANGUAGE = "en";

export const normalizeLang = (code) => {
  if (!code) return DEFAULT_LANGUAGE;
  const lower = String(code).toLowerCase().trim();
  if (lower === "fn" || lower === "fr" || lower.startsWith("fr-")) return "fr";
  if (lower === "en" || lower.startsWith("en-")) return "en";
  return lower;
};

export const localeUrl = (lang) => `/locales/${normalizeLang(lang)}.json`;

export const directionOf = (lang) =>
  LANGUAGES.find((l) => l.code === normalizeLang(lang))?.dir || "ltr";

export function translate(dictionary, text) {
  if (!dictionary || !text) return text;
  if (typeof text !== "string") return text;
  const trimmed = text.trim();
  return (
    dictionary[text] ||
    dictionary[trimmed] ||
    dictionary[trimmed.toLowerCase()] ||
    text
  );
}
