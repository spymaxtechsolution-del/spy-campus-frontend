import * as React from "react";

const CONSENT_STORAGE_KEY = "spycampus_cookie_consent";
const CONSENT_VERSION = 1;

export interface CookiePreferences {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  version: number;
  updatedAt: string;
}

export type OptionalCookieCategory = "preferences" | "analytics";

interface CookieConsentContextValue {
  consent: CookiePreferences | null;
  hasResponded: boolean;
  isSettingsOpen: boolean;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (prefs: { preferences: boolean; analytics: boolean }) => void;
  openCookieSettings: () => void;
  closeCookieSettings: () => void;
  hasConsent: (category: OptionalCookieCategory) => boolean;
}

const CookieConsentContext = React.createContext<CookieConsentContextValue | null>(null);

function readStoredConsent(): CookiePreferences | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (
      parsed &&
      parsed.version === CONSENT_VERSION &&
      typeof parsed.preferences === "boolean" &&
      typeof parsed.analytics === "boolean"
    ) {
      return {
        essential: true,
        preferences: parsed.preferences,
        analytics: parsed.analytics,
        version: CONSENT_VERSION,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredConsent(prefs: CookiePreferences): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private browsing write errors
  }
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = React.useState<CookiePreferences | null>(() => readStoredConsent());
  const [isSettingsOpen, setIsSettingsOpen] = React.useState<boolean>(false);

  const persistConsent = React.useCallback((preferences: boolean, analytics: boolean) => {
    const next: CookiePreferences = {
      essential: true,
      preferences,
      analytics,
      version: CONSENT_VERSION,
      updatedAt: new Date().toISOString(),
    };
    writeStoredConsent(next);
    setConsent(next);
    setIsSettingsOpen(false);
  }, []);

  const acceptAll = React.useCallback(() => {
    persistConsent(true, true);
  }, [persistConsent]);

  const rejectNonEssential = React.useCallback(() => {
    persistConsent(false, false);
  }, [persistConsent]);

  const savePreferences = React.useCallback(
    (prefs: { preferences: boolean; analytics: boolean }) => {
      persistConsent(prefs.preferences, prefs.analytics);
    },
    [persistConsent]
  );

  const openCookieSettings = React.useCallback(() => {
    setIsSettingsOpen(true);
  }, []);

  const closeCookieSettings = React.useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  const hasConsent = React.useCallback(
    (category: OptionalCookieCategory) => {
      if (!consent) return false;
      return Boolean(consent[category]);
    },
    [consent]
  );

  const value = React.useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      hasResponded: consent !== null,
      isSettingsOpen,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      openCookieSettings,
      closeCookieSettings,
      hasConsent,
    }),
    [
      consent,
      isSettingsOpen,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      openCookieSettings,
      closeCookieSettings,
      hasConsent,
    ]
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

export function useCookieConsent() {
  const ctx = React.useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error("useCookieConsent must be used within CookieConsentProvider");
  }
  return ctx;
}
