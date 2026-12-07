import * as React from "react";
import { MessageSquare, ShieldCheck, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SupportQueryReply } from "@/services/supportQueryService";
import { formatSupportDateTime } from "../utils";

export interface SupportConversationProps {
  replies: SupportQueryReply[];
}

export function SupportConversation({ replies }: SupportConversationProps) {
  const orderedReplies = React.useMemo(() => {
    const list = Array.isArray(replies) ? [...replies] : [];
    return list.sort((a, b) => {
      const ta = new Date(a.createdAt || a.timestamp || 0).getTime();
      const tb = new Date(b.createdAt || b.timestamp || 0).getTime();
      if (Number.isNaN(ta) || Number.isNaN(tb)) return 0;
      return ta - tb;
    });
  }, [replies]);

  if (orderedReplies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-navy-200 bg-navy-50/30 px-4 py-8 text-center">
        <MessageSquare className="h-6 w-6 text-slate-400" />
        <p className="text-xs font-semibold text-navy-800">No replies yet</p>
        <p className="text-[11px] text-slate-500">
          Updates and replies between you and Super Admin will appear here chronologically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orderedReplies.map((reply, idx) => {
        const roleUpper = (reply.senderRole || "").toUpperCase();
        const isAdmin = roleUpper === "ADMIN";
        const isSuperAdmin = roleUpper === "SUPER_ADMIN" || !isAdmin;
        const senderName =
          reply.senderName ||
          (isAdmin ? "School Admin" : "Super Admin Support");
        const roleLabel = isSuperAdmin ? "SUPER_ADMIN" : "ADMIN";
        const timestamp = reply.createdAt || reply.timestamp;

        return (
          <div
            key={reply.replyId ?? reply.id ?? `reply-${idx}`}
            className={cn(
              "flex w-full",
              isAdmin ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%]",
                isAdmin
                  ? "rounded-br-sm bg-navy-900 text-white"
                  : "rounded-bl-sm border border-emerald-200 bg-emerald-50/70 text-navy-900"
              )}
            >
              {/* Sender Meta */}
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-bold",
                    isAdmin ? "text-gold-300" : "text-emerald-800"
                  )}
                >
                  {isSuperAdmin ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5" />
                  )}
                  {senderName}
                </span>

                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase",
                    isAdmin
                      ? "bg-white/15 text-navy-100"
                      : "bg-emerald-100 text-emerald-800"
                  )}
                >
                  {roleLabel}
                </span>
              </div>

              {/* Message Body */}
              <p
                className={cn(
                  "whitespace-pre-wrap text-xs leading-relaxed sm:text-sm",
                  isAdmin ? "text-white" : "text-navy-900"
                )}
              >
                {reply.message}
              </p>

              {/* Date and Time */}
              <p
                className={cn(
                  "mt-2 text-[10px]",
                  isAdmin ? "text-navy-300 text-right" : "text-slate-500"
                )}
              >
                {formatSupportDateTime(timestamp)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
