"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_LANGUAGE, LANGUAGES, localeUrl, normalizeLang, translate } from "@/lib/i18n";

const KEY = "lang";
const EVENT = "lang:changed";

const isLanguage = (value) => {
  const norm = normalizeLang(value);
  return LANGUAGES.some((l) => l.code === norm);
};

// In-memory cache for dictionaries
const dictionaries = {};
const loading = new Set();

async function loadDictionary(lang) {
  const norm = normalizeLang(lang);
  if (norm === DEFAULT_LANGUAGE || dictionaries[norm] || loading.has(norm)) return;
  loading.add(norm);
  try {
    const res = await fetch(localeUrl(norm));
    if (res.ok) {
      dictionaries[norm] = await res.json();
    }
  } catch (err) {
    console.error("Failed to load dictionary:", err);
  } finally {
    loading.delete(norm);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(EVENT));
    }
  }
}

function snapshot() {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  try {
    let stored = window.localStorage.getItem(KEY);
    if (!stored) {
      const match = document.cookie.match(/(?:^|;\s*)lang=([^;]+)/);
      stored = match ? match[1] : null;
    }
    const norm = normalizeLang(stored);
    return isLanguage(norm) ? norm : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function subscribe(onChange) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useLanguage() {
  const rawLang = useSyncExternalStore(subscribe, snapshot, () => DEFAULT_LANGUAGE);
  const lang = normalizeLang(rawLang);
  const dictionary = useSyncExternalStore(
    subscribe,
    () => dictionaries[lang],
    () => undefined
  );

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.documentElement.dir = "ltr";
    }
    void loadDictionary(lang);
  }, [lang]);

  const setLang = useCallback((next) => {
    if (typeof window !== "undefined") {
      const norm = normalizeLang(next);
      try {
        window.localStorage.setItem(KEY, norm);
        document.cookie = `${KEY}=${norm}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {}
      void loadDictionary(norm);
      window.dispatchEvent(new Event(EVENT));
    }
  }, []);

  const t = useCallback((text, values) => translate(dictionary, text, values), [dictionary]);

  return { lang, setLang, t, dictionary };
}

