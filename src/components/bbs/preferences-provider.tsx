"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import {
  CRT_THEME_STORAGE_KEY,
  JP_MODE_STORAGE_KEY,
} from "@/lib/anonymous-token";

export type CrtTheme =
  | "green"
  | "amber"
  | "cyan"
  | "pookie-dark"
  | "pookie-light"
  | "newsprint";
export type JpMode = "jp" | "en";

export const CRT_THEME_OPTIONS: ReadonlyArray<{
  id: CrtTheme;
  shortLabel: string;
  jpLabel: string;
}> = [
  { id: "green", shortLabel: "GREEN", jpLabel: "緑P31" },
  { id: "amber", shortLabel: "AMBER", jpLabel: "琥珀P3" },
  { id: "cyan", shortLabel: "CYAN", jpLabel: "蒼98" },
  { id: "pookie-dark", shortLabel: "POOKIE_B", jpLabel: "ぴん黒" },
  { id: "pookie-light", shortLabel: "POOKIE_W", jpLabel: "ぴん白" },
  { id: "newsprint", shortLabel: "GAZETTE", jpLabel: "新聞紙" },
];

const PREFS_EVENT = "tcr-preferences-change";

function subscribePrefs(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PREFS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PREFS_EVENT, onStoreChange);
  };
}

function getThemeSnapshot(): CrtTheme {
  const stored = window.localStorage.getItem(CRT_THEME_STORAGE_KEY);
  if (
    stored === "amber" ||
    stored === "cyan" ||
    stored === "pookie-dark" ||
    stored === "pookie-light" ||
    stored === "newsprint" ||
    stored === "green"
  ) {
    return stored;
  }
  return "green";
}

function getJpModeSnapshot(): JpMode {
  const stored = window.localStorage.getItem(JP_MODE_STORAGE_KEY);
  return stored === "en" ? "en" : "jp";
}

interface PreferencesContextValue {
  theme: CrtTheme;
  jpMode: JpMode;
  setTheme: (next: CrtTheme) => void;
  toggleJpMode: () => JpMode;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = useSyncExternalStore<CrtTheme>(
    subscribePrefs,
    getThemeSnapshot,
    () => "green"
  );
  const jpMode = useSyncExternalStore<JpMode>(
    subscribePrefs,
    getJpModeSnapshot,
    () => "jp"
  );

  useEffect(() => {
    if (theme === "green") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  const setTheme = useCallback((next: CrtTheme) => {
    window.localStorage.setItem(CRT_THEME_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  }, []);

  const toggleJpMode = useCallback((): JpMode => {
    const next: JpMode = getJpModeSnapshot() === "jp" ? "en" : "jp";
    window.localStorage.setItem(JP_MODE_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PREFS_EVENT));
    return next;
  }, []);

  return (
    <PreferencesContext.Provider
      value={{ theme, jpMode, setTheme, toggleJpMode }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function useBbsPreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error(
      "useBbsPreferences must be used within a PreferencesProvider."
    );
  }
  return ctx;
}

export function BbsText({ jp, en }: { jp: string; en: string }) {
  const { jpMode } = useBbsPreferences();
  return <>{jpMode === "jp" ? jp : en}</>;
}
