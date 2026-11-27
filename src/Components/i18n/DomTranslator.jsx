"use client";

import { useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { DEFAULT_LANGUAGE } from "@/lib/i18n";

const ATTRIBUTES = ["placeholder", "aria-label", "title", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);

const textState = new WeakMap();
const attrState = new WeakMap();

const normalise = (text) => text.trim().replace(/\s+/g, " ");

function render(original, dictionary, translating) {
  if (!translating || !dictionary) return original;
  const key = normalise(original);
  let target = dictionary[key];
  if (!target && dictionary[key.toLowerCase()]) {
    target = dictionary[key.toLowerCase()];
  }

  // Handle "{number|percent} {word}" e.g. "12 pending" or "10% success rate"
  if (!target) {
    const numPrefixMatch = key.match(/^([\d.,]+%?)\s+(.+)$/);
    if (numPrefixMatch) {
      const [, num, rest] = numPrefixMatch;
      const subTarget = dictionary[rest] || dictionary[rest.toLowerCase()];
      if (subTarget) {
        target = `${num} ${subTarget}`;
      }
    }
  }

  // Handle "{prefix} {number|identifier}" e.g. "Slot #1", "Stop 2", "Items (5)"
  if (!target) {
    const numSuffixMatch = key.match(/^(.+?)\s+([#№]?\d+(?:\.\d+)?|\(\d+\))$/);
    if (numSuffixMatch) {
      const [, prefix, num] = numSuffixMatch;
      const subTarget = dictionary[prefix] || dictionary[prefix.toLowerCase()];
      if (subTarget) {
        target = `${subTarget} ${num}`;
      }
    }
  }

  // Handle prefix ": {text}" e.g. ": All customer orders..."
  if (!target && key.startsWith(": ")) {
    const rest = key.slice(2).trim();
    const subTarget = dictionary[rest] || dictionary[rest.toLowerCase()];
    if (subTarget) {
      target = `: ${subTarget}`;
    }
  }

  if (!target || target === key) return original;
  const start = original.length - original.trimStart().length;
  const end = original.length - original.trimEnd().length;
  return original.slice(0, start) + target + (end > 0 ? original.slice(original.length - end) : "");
}

const skipped = (el) => {
  if (!el || SKIP_TAGS.has(el.tagName)) return true;
  const noTrans = el.closest?.('[translate="no"]');
  // Root <html> has translate="no" to stop Google Chrome translation engine from breaking React hydration.
  // Ignore it so that our internal DomTranslator translates the UI.
  if (noTrans && noTrans !== document.documentElement && noTrans !== document.body) {
    return true;
  }
  return false;
};

function translateText(node, dictionary, translating) {
  if (skipped(node.parentElement)) return;
  const known = textState.get(node);
  const original = known && node.data === known.applied ? known.original : node.data;
  if (!original.trim()) return;
  const applied = render(original, dictionary, translating);
  if (node.data !== applied) node.data = applied;
  textState.set(node, { original, applied });
}

function translateAttributes(el, dictionary, translating) {
  if (skipped(el)) return;
  const known = attrState.get(el) || {};
  for (const name of ATTRIBUTES) {
    const value = el.getAttribute(name);
    if (value === null) continue;
    const prior = known[name];
    const original = prior && value === prior.applied ? prior.original : value;
    const applied = render(original, dictionary, translating);
    if (value !== applied) el.setAttribute(name, applied);
    known[name] = { original, applied };
  }
  attrState.set(el, known);
}

function translateTree(root, dictionary, translating) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) return translateText(root, dictionary, translating);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root;
  translateAttributes(el, dictionary, translating);
  if (el.querySelectorAll) {
    el.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach((child) =>
      translateAttributes(child, dictionary, translating)
    );
  }
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    translateText(node, dictionary, translating);
    node = walker.nextNode();
  }
}

export default function DomTranslator() {
  const { lang, dictionary } = useLanguage();

  useEffect(() => {
    const translating = lang !== DEFAULT_LANGUAGE;
    if (translating && !dictionary) return;

    const pending = new Set();
    let frame = 0;
    const flush = () => {
      frame = 0;
      pending.forEach((node) => node.isConnected && translateTree(node, dictionary, translating));
      pending.clear();
    };
    const schedule = (node) => {
      pending.add(node);
      if (!frame) frame = requestAnimationFrame(flush);
    };

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "childList") record.addedNodes.forEach(schedule);
        else if (record.type === "characterData") schedule(record.target);
        else if (record.target.nodeType === Node.ELEMENT_NODE) schedule(record.target);
      }
    });

    const start = window.setTimeout(() => {
      translateTree(document.body, dictionary, translating);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...ATTRIBUTES],
      });
    }, 60);

    return () => {
      window.clearTimeout(start);
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [lang, dictionary]);

  return null;
}

