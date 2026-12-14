import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: string; positive: boolean };
  tone?: "navy" | "gold" | "sky" | "success" | "warning" | "error";
  className?: string;
}

const TONE_STYLES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  navy: "bg-navy-50 text-navy-700",
  gold: "bg-gold-50 text-amber-800",
  sky: "bg-sky-50 text-sky-700",
  success: "bg-success-50 text-success-600",
  warning: "bg-warning-50 text-amber-800",
  error: "bg-error-50 text-error-600",
};

export function StatCard({ label, value, icon: Icon, trend, tone = "navy", className }: StatCardProps) {
  return (
    <Card className={cn("p-3.5 sm:p-5 transition-shadow hover:shadow-[var(--shadow-card-hover)]", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className={cn("flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl", TONE_STYLES[tone])}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        {trend && (
          <span
            className={cn(
              "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
              trend.positive ? "bg-success-50 text-success-600" : "bg-error-50 text-error-600"
            )}
          >
            {trend.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <p className="mt-3 sm:mt-4 font-display text-lg sm:text-2xl font-bold text-navy-900 break-words">{value}</p>
      <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-500">{label}</p>
    </Card>
  );
}
