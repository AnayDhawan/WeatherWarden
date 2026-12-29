"use client";
// The site theme. The visitor picks one of three: system (follow the device), day or night. The pick is saved in this browser under
// "ww-theme" ("day" or "night"; no entry means system). What the page paints is the resolved theme, always "day" or "night".
// The store is plain module state with subscribers so the footer control, the settings row and the shell all stay in step.
import { useSyncExternalStore } from "react";

export type ThemeChoice = "system" | "day" | "night";
export type Theme = "day" | "night";

export const THEME_KEY = "ww-theme";
export const THEME_CHOICES: readonly ThemeChoice[] = ["system", "day", "night"];

const listeners = new Set<() => void>();
let choice: ThemeChoice | null = null;

function readChoice(): ThemeChoice {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "day" || v === "night" ? v : "system";
  } catch {
    return "system";
  }
}

function lightQuery(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: light)") : null;
}

/** The device's theme. Night when the device says nothing (the brand default). */
export function systemTheme(): Theme {
  return lightQuery()?.matches ? "day" : "night";
}

export function resolveTheme(c: ThemeChoice): Theme {
  return c === "system" ? systemTheme() : c;
}

export function getChoice(): ThemeChoice {
  if (choice === null) choice = readChoice();
  return choice;
}
export const getServerChoice = (): ThemeChoice => "system";

export function getTheme(): Theme {
  return resolveTheme(getChoice());
}
export const getServerTheme = (): Theme => "night";

export function setChoice(next: ThemeChoice): void {
  choice = next;
  try {
    if (next === "system") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked. The pick then lasts for this page view only.
  }
  listeners.forEach((l) => l());
}

export function subscribeTheme(cb: () => void): () => void {
  listeners.add(cb);
  // while the pick is "system", a change on the device (night falls, the visitor flips the OS) repaints the site too
  const q = lightQuery();
  q?.addEventListener("change", cb);
  return () => {
    listeners.delete(cb);
    q?.removeEventListener("change", cb);
  };
}

/** The visitor's pick (system, day or night). */
export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribeTheme, getChoice, getServerChoice);
}

/** What the page paints right now: day or night. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
}

/**
 * Inline script for the top of the shell. It sets the theme on the shell and on <html> before the first paint, so a visitor on a light device
 * (or with day saved) never sees a night flash. It must stay in step with readChoice and systemTheme above.
 * It also turns on the floating scrollbar (html[data-ww-scroll="custom"]) unless the device is touch-first and draws its own overlay bar.
 */
export const THEME_PREPAINT = `(function(){try{var s=document.currentScript,e=s&&s.parentElement,v=null;try{v=localStorage.getItem("${THEME_KEY}")}catch(x){}var t=v==="day"||v==="night"?v:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"day":"night");if(e)e.setAttribute("data-theme",t);document.documentElement.setAttribute("data-theme",t);if(!(window.matchMedia&&window.matchMedia("(pointer: coarse)").matches))document.documentElement.setAttribute("data-ww-scroll","custom")}catch(x){}})()`;
