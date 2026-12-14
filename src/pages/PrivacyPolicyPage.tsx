import { Link } from "react-router-dom";
import { ArrowLeft, Cookie, Lock, Mail, Phone, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCookieConsent } from "@/context/CookieConsentContext";
import spyCampusLogoSm from "@/assets/spy-campus-logo-sm.png";

const SECTIONS = [
  {
    id: "information-collected",
    title: "1. Information Collected",
    body: [
      "Spy Campus collects information necessary to operate an institutional school management platform. Depending on your role, this may include names, school identifiers, email addresses, contact phone numbers, academic records, and system usage logs generated during authenticated sessions.",
    ],
  },
  {
    id: "account-information",
    title: "2. Student, Teacher, and School Account Information",
    body: [
      "Educational institutions (schools) act as the data controllers for student, parent/guardian, teacher, and staff records entered into the platform. Student profiles may contain admission numbers, class and section assignments, roll numbers, attendance records, fee histories, homework submissions, and examination marks.",
      "Teacher and staff profiles may contain designations, assigned classes, subject allocations, attendance, and payroll or administrative records managed exclusively by authorized school administrators.",
    ],
  },
  {
    id: "how-used",
    title: "3. How Information Is Used",
    body: [
      "Collected data is used strictly to deliver core school ERP operations: authenticating users across Admin, Teacher, and Student portals; managing daily attendance, fees, fee receipts, examinations, report cards, notices, and support queries; and delivering password reset OTPs or administrative fee reminders requested by the institution.",
      "Spy Campus does not sell student, parent, or staff personal data to third-party advertisers.",
    ],
  },
  {
    id: "data-security",
    title: "4. Data Security",
    body: [
      "Communications between your browser and Spy Campus services are encrypted over HTTPS/TLS in production. Access to administrative, teacher, and student portals is enforced via role-based Bearer JWT authentication tokens verified by backend APIs.",
      "No frontend storage mechanism can substitute for server-side authorization; institutions and users should keep credentials confidential, use strong passwords, and log out when using shared devices.",
    ],
  },
  {
    id: "data-sharing",
    title: "5. Data Sharing",
    body: [
      "Personal and academic records are accessible only to authorized school personnel, the respective student/parent account, and trusted infrastructure providers (such as cloud hosting or transactional email delivery configured by the school) solely to provide the ERP service or comply with applicable law.",
    ],
  },
  {
    id: "cookies",
    title: "6. Cookies and Similar Technologies",
    body: [
      "Spy Campus uses essential local browser storage and cookies strictly required to maintain authenticated sessions, role routing, and your saved privacy consent preferences.",
      "Non-essential preference or analytics cookies are disabled by default and are only activated if you explicitly choose to allow them in the cookie consent preferences.",
    ],
  },
  {
    id: "data-retention",
    title: "7. Data Retention",
    body: [
      "Student, faculty, and financial records are retained for the duration of the institution's active subscription and as required by applicable educational and accounting regulations, or until deletion is requested by the authorized school administrator.",
    ],
  },
  {
    id: "user-rights",
    title: "8. User Rights and Contact Information",
    body: [
      "Students, parents, teachers, and school administrators may request access, correction, or deletion of personal records through their school administration or by contacting Spy Campus / Spy Max Tech Solution support:",
    ],
  },
  {
    id: "policy-updates",
    title: "9. Policy Updates",
    body: [
      "We may update this Privacy Policy periodically to reflect legal, technical, or operational changes. Any updates will be published on this page with a revised effective date.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  const { openCookieSettings } = useCookieConsent();

  usePageMeta({
    title: "Privacy Policy | Spy Campus",
    description:
      "Read how Spy Campus collects, protects, and manages school, student, teacher, and administrator data, cookies, and privacy rights.",
    canonicalPath: "/privacy-policy",
    robots: "index, follow",
  });

  return (
    <div className="min-h-screen bg-surface text-navy-900">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-400 rounded-lg">
            <img
              src={spyCampusLogoSm}
              alt="Spy Campus"
              width={73}
              height={40}
              decoding="async"
              className="h-9 w-auto object-contain"
            />
            <span className="font-display text-base font-bold text-navy-900">Spy Campus</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={openCookieSettings} className="gap-1.5">
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              Cookie Settings
            </Button>
            <Link
              to="/login"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-700">
            <ShieldCheck className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
            Data Privacy &amp; Protection
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-600">
            Effective Date: December 8, 2026 &bull; Applies to Spy Campus School Management ERP
          </p>
        </div>

        <Card>
          <CardContent className="divide-y divide-navy-100 p-6 sm:p-8">
            {SECTIONS.map((section) => (
              <section key={section.id} id={section.id} className="py-5 first:pt-0 last:pb-0">
                <h2 className="font-display text-lg font-bold text-navy-900">{section.title}</h2>
                <div className="mt-2 space-y-2.5 text-sm leading-relaxed text-slate-700">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                {section.id === "cookies" && (
                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={openCookieSettings}
                      className="gap-1.5"
                    >
                      <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
                      Manage Cookie Preferences
                    </Button>
                  </div>
                )}

                {section.id === "user-rights" && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-navy-100 bg-navy-50/50 p-4 text-xs sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-royal-600" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-navy-900">Support Phone &amp; WhatsApp</p>
                        <a href="tel:8002003248" className="text-royal-600 hover:underline">
                          8002003248
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-royal-600" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-navy-900">Support Email</p>
                        <a
                          href="mailto:spymaxtechsolution@gmail.com"
                          className="break-all text-royal-600 hover:underline"
                        >
                          spymaxtechsolution@gmail.com
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 sm:col-span-2">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" aria-hidden="true" />
                      <div className="space-y-1 text-slate-600">
                        <p>
                          <strong className="text-navy-900">Legal Entity:</strong>{" "}
                          Spy Max Tech Solution ([Insert Registered Company Name / Registration No.])
                        </p>
                        <p>
                          <strong className="text-navy-900">Registered Address:</strong>{" "}
                          [Insert Verified Business Office Address]
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </CardContent>
        </Card>
      </main>

      <footer className="border-t border-navy-100 bg-white py-6 text-center text-xs text-slate-600">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p>&copy; 2026 Spy Campus. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="font-medium text-royal-600 hover:underline">
              Sign In
            </Link>
            <button
              type="button"
              onClick={openCookieSettings}
              className="font-medium text-royal-600 hover:underline"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
