import { RotateCw } from "lucide-react";

export function RouteLoading() {
  return (
    <div className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-royal-50 text-royal-600 shadow-xs">
        <RotateCw className="h-6 w-6 animate-spin" />
      </div>
      <p className="text-xs font-medium text-slate-500">Loading Spy Campus module…</p>
    </div>
  );
}
