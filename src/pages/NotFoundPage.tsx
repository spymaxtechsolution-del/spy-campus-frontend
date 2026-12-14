import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LogIn } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCookieConsent } from "@/context/CookieConsentContext";
import spyCampusLogoSm from "@/assets/spy-campus-logo-sm.png";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { openCookieSettings } = useCookieConsent();

  usePageMeta({
    title: "Page Not Found | Spy Campus",
    description: "The requested Spy Campus page could not be found.",
    robots: "noindex, nofollow",
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-surface px-6 py-10 text-center">
      <Link to="/" className="rounded-xl bg-white p-2.5 border border-navy-100 shadow-sm">
        <img
          src={spyCampusLogoSm}
          alt="Spy Campus"
          width={73}
          height={40}
          decoding="async"
          className="h-9 w-auto object-contain"
        />
      </Link>

      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-700">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-royal-600">Error 404</p>
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">Page not found</h1>
        <p className="max-w-md text-sm text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist, was moved, or requires different
          portal permissions.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="primary" onClick={() => navigate("/")} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Button>
        <Link to="/login" className={buttonVariants({ variant: "outline" })}>
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Sign In
        </Link>
      </div>

      <nav aria-label="Footer links" className="mt-4 flex items-center gap-4 text-xs text-slate-600">
        <Link to="/privacy-policy" className="font-medium text-royal-600 hover:underline">
          Privacy Policy
        </Link>
        <span aria-hidden="true">&bull;</span>
        <button
          type="button"
          onClick={openCookieSettings}
          className="font-medium text-royal-600 hover:underline"
        >
          Cookie Settings
        </button>
      </nav>
    </main>
  );
}
