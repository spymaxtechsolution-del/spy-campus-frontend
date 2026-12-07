import * as React from "react";
import { RotateCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import {
  supportQueryService,
  parseSupportApiError,
} from "@/services/supportQueryService";

export interface SupportReplyFormProps {
  queryId: string;
  onReplySent: () => void | Promise<void>;
}

export function SupportReplyForm({ queryId, onReplySent }: SupportReplyFormProps) {
  const { toast } = useToast();
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = message.trim();
    if (!trimmed) {
      setError("Please enter a reply message before sending.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await supportQueryService.replyToSupportQuery(queryId, trimmed);
      setMessage("");
      toast({
        title: "Reply Sent",
        description: res.message || "Your reply has been added to the conversation.",
        variant: "success",
      });
      await onReplySent();
    } catch (err) {
      const parsed = parseSupportApiError(err, "Failed to send reply.");
      setError(parsed.message);
      toast({
        title: "Reply Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t border-navy-100 pt-4">
      <div className="space-y-1.5">
        <Label htmlFor="sq-reply-input" className="text-xs font-semibold text-navy-900">
          Add Reply
        </Label>
        <textarea
          id="sq-reply-input"
          rows={3}
          placeholder="Type your follow-up message or additional reference details..."
          value={message}
          disabled={submitting}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError(null);
          }}
          className={cn(
            "flex min-h-[88px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-400 focus-visible:border-navy-400 disabled:cursor-not-allowed disabled:opacity-50",
            error ? "border-error-500 focus-visible:ring-error-500" : "border-navy-200"
          )}
        />
        {error && <p className="text-xs font-medium text-error-600">{error}</p>}
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={submitting || !message.trim()}
          className="gap-2 font-semibold"
        >
          {submitting ? (
            <>
              <RotateCw className="h-3.5 w-3.5 animate-spin" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              <span>Send Reply</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
