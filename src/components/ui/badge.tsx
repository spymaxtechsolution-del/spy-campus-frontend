import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-navy-50 text-navy-700 ring-navy-200",
        success: "bg-success-50 text-success-600 ring-success-500/30",
        warning: "bg-warning-50 text-warning-600 ring-warning-500/30",
        error: "bg-error-50 text-error-600 ring-error-500/30",
        gold: "bg-gold-50 text-gold-600 ring-gold-400/40",
        sky: "bg-sky-50 text-sky-500 ring-sky-300/50",
        outline: "bg-white text-slate-600 ring-navy-200",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
