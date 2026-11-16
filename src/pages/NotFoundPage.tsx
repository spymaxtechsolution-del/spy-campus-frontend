import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export default function NotFoundPage() {
  const navigate = useNavigate();

  React.useEffect(() => {
    document.title = "Page Not Found | Spy Campus";
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-400">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="font-display text-2xl font-bold text-navy-900">Page not found</h1>
      <p className="max-w-sm text-sm text-slate-500">The page you're looking for doesn't exist or you don't have access to it.</p>
      <Button variant="primary" onClick={() => navigate("/")}>Go to Homepage</Button>
    </div>
  );
}
