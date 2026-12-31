"use client";

import { useState } from "react";
import type { StreamChat } from "stream-chat";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface ReportDialogProps {
  client: StreamChat;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetId: string;
  targetType: "message" | "user";
}

const REASONS = [
  { value: "spam", label: "Spam or unwanted messages" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "scam", label: "Scam or fraud" },
  { value: "other", label: "Other" },
];

export default function ReportDialog({
  client,
  open,
  onOpenChange,
  targetId,
  targetType,
}: ReportDialogProps) {
  const { toast } = useToast();

  const [reason, setReason] = useState("spam");
  const [pending, setPending] = useState(false);

  async function submitReport() {
    if (pending || !targetId) return;

    setPending(true);

    try {
      if (targetType === "message") {
        await client.moderation.flagMessage({
          message_id: targetId,
          reason,
        });
      } else {
        await client.moderation.flagUser({
          user_id: targetId,
          reason,
        });
      }

      toast({
        title: "Report submitted",
        description: "Your report has been sent for review.",
      });

      setReason("spam");
      onOpenChange(false);
    } catch {
      toast({
        title: "Unable to submit report",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!pending) onOpenChange(value);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Report {targetType === "user" ? "developer" : "message"}
          </DialogTitle>

          <DialogDescription>
            Select the reason for your report.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {REASONS.map((item) => (
            <label
              key={item.value}
              className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition-colors hover:bg-accent"
            >
              <input
                type="radio"
                name="report-reason"
                value={item.value}
                checked={reason === item.value}
                disabled={pending}
                onChange={() => setReason(item.value)}
                className="accent-primary"
              />

              {item.label}
            </label>
          ))}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => void submitReport()}
          >
            {pending ? "Submitting..." : "Submit report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
