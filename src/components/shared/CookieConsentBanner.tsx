import * as React from "react";
import { Link } from "react-router-dom";
import { Cookie, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCookieConsent } from "@/context/CookieConsentContext";

export function CookieConsentBanner() {
  const {
    consent,
    hasResponded,
    isSettingsOpen,
    acceptAll,
    rejectNonEssential,
    savePreferences,
    closeCookieSettings,
  } = useCookieConsent();

  const [showCustomize, setShowCustomize] = React.useState(false);
  const [prefEnabled, setPrefEnabled] = React.useState<boolean>(consent?.preferences ?? false);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState<boolean>(consent?.analytics ?? false);

  React.useEffect(() => {
    if (isSettingsOpen) {
      setShowCustomize(true);
      setPrefEnabled(consent?.preferences ?? false);
      setAnalyticsEnabled(consent?.analytics ?? false);
    }
  }, [isSettingsOpen, consent]);

  const isVisible = !hasResponded || isSettingsOpen;
  if (!isVisible) return null;

  return (
    <aside
      aria-label="Cookie consent and privacy preferences"
      role="region"
      className="no-print fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto border-t border-navy-200 bg-white/95 p-4 shadow-[var(--shadow-pop)] backdrop-blur-md sm:p-5"
    >
      <div className="mx-auto max-w-6xl">
        {!showCustomize ? (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Cookie className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-display font-semibold text-navy-900">
                  Your Privacy &amp; Cookie Preferences
                </p>
                <p className="max-w-3xl text-xs leading-relaxed text-slate-600">
                  Spy Campus uses strictly essential browser storage and cookies required for
                  authentication, security, and session management. Optional preference and
                  analytics cookies remain disabled unless you consent. Read our{" "}
                  <Link
                    to="/privacy-policy"
                    className="font-semibold text-royal-600 underline-offset-2 hover:underline"
                  >
                    Privacy Policy
                  </Link>{" "}
                  for details.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCustomize(true)}
                className="gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Customize Preferences
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={rejectNonEssential}
              >
                Reject Non-Essential
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={acceptAll}
              >
                Accept All
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-navy-100 pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-royal-600" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Customize Cookie Preferences
                  </h2>
                  <p className="text-xs text-slate-600">
                    Manage which storage categories Spy Campus may use on this device.
                  </p>
                </div>
              </div>
              {hasResponded && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomize(false);
                    closeCookieSettings();
                  }}
                  aria-label="Close cookie preferences"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-navy-50 hover:text-navy-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-navy-100 bg-navy-50/50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">Essential Cookies</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    Always Active
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Required for login sessions, role-based access control, CSRF protection, and
                  saving your cookie consent choice. Cannot be disabled.
                </p>
              </div>

              <div className="rounded-xl border border-navy-100 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="cookie-pref-switch" className="text-xs font-bold text-navy-900 cursor-pointer">
                    Interface Preferences
                  </label>
                  <Switch
                    id="cookie-pref-switch"
                    checked={prefEnabled}
                    onCheckedChange={setPrefEnabled}
                    aria-label="Toggle interface preferences cookies"
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Remembers optional UI display settings such as table filters or layout state
                  between visits.
                </p>
              </div>

              <div className="rounded-xl border border-navy-100 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="cookie-analytics-switch" className="text-xs font-bold text-navy-900 cursor-pointer">
                    Performance &amp; Analytics
                  </label>
                  <Switch
                    id="cookie-analytics-switch"
                    checked={analyticsEnabled}
                    onCheckedChange={setAnalyticsEnabled}
                    aria-label="Toggle optional analytics cookies"
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Helps measure page load performance and usability improvements. Disabled by
                  default unless you opt in.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Link
                to="/privacy-policy"
                className="text-xs font-semibold text-royal-600 hover:underline"
              >
                View full Privacy Policy
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={rejectNonEssential}
                >
                  Reject Non-Essential
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => savePreferences({ preferences: prefEnabled, analytics: analyticsEnabled })}
                >
                  Save Preferences
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={acceptAll}
                >
                  Accept All
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
