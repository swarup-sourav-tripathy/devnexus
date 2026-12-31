"use client";

import { useState } from "react";
import type {
  Channel,
  LocalMessage,
  StreamChat,
} from "stream-chat";

import {
  MoreHorizontal,
  Reply,
  Copy,
  Pencil,
  Trash2,
  SmilePlus,
  Check,
  Flag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import ReportDialog from "./ReportDialog";

const REACTIONS = [
  { type: "like", emoji: "\u{1F44D}", label: "Like" },
  { type: "love", emoji: "\u2764\uFE0F", label: "Love" },
  { type: "haha", emoji: "\u{1F602}", label: "Laugh" },
  { type: "wow", emoji: "\u{1F62E}", label: "Wow" },
  { type: "sad", emoji: "\u{1F622}", label: "Sad" },
  { type: "fire", emoji: "\u{1F525}", label: "Fire" },
] as const;

interface MessageActionsProps {
  client: StreamChat;
  channel: Channel;
  message: LocalMessage;
  own: boolean;
  online: boolean;
  onReply: () => void;
}

export default function MessageActions({
  client,
  channel,
  message,
  own,
  online,
  onReply,
}: MessageActionsProps) {
  const { toast } = useToast();

  const [mode, setMode] = useState<
    "edit" | "delete" | null
  >(null);

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const deleted =
    message.type === "deleted" ||
    Boolean(message.deleted_at);

  const hasReaction = (type: string) =>
    Boolean(
      message.own_reactions?.some(
        (reaction) => reaction.type === type,
      ),
    );

  async function runAction(
    action: () => Promise<unknown>,
    errorMessage: string,
  ) {
    if (busy || !online || deleted) return false;

    setBusy(true);

    try {
      await action();
      return true;
    } catch {
      toast({
        title: errorMessage,
        variant: "destructive",
      });

      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggleReaction(type: string) {
    await runAction(async () => {
      if (hasReaction(type)) {
        await channel.messageOperations.deleteReaction({
          messageId: message.id,
          type,
        });
      } else {
        await channel.messageOperations.addReaction({
          messageId: message.id,
          reaction: { type },
          options: {
            enforce_unique: true,
          },
        });
      }
    }, "Unable to update reaction.");
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(
        message.text ?? "",
      );

      toast({
        title: "Message copied",
      });
    } catch {
      toast({
        title: "Unable to copy message",
        variant: "destructive",
      });
    }
  }

  async function saveEdit() {
    const text = draft.trim();

    if (
      !own ||
      !text ||
      text.length > 5000 ||
      text === message.text
    ) {
      return;
    }

    const success = await runAction(
      () =>
        client.updateMessagePartial(
          { id: message.id },
          { set: { text } },
        ),
      "Unable to edit message.",
    );

    if (success) {
      setMode(null);
    }
  }

  async function deleteMessage() {
    if (!own) return;

    const success = await runAction(
      () =>
        client.deleteMessage(
          { id: message.id },
          { hard: false },
        ),
      "Unable to delete message.",
    );

    if (success) {
      setMode(null);
    }
  }

  if (deleted) return null;

  return (
    <>
      <div
        className={cn(
          "flex flex-wrap items-center gap-1.5",
          own ? "justify-end" : "justify-start",
        )}
      >
        {/* Existing reactions */}
        {REACTIONS.map(({ type, emoji, label }) => {
          const count =
            message.reaction_groups?.[type]?.count ?? 0;

          if (!count) return null;

          const selected = hasReaction(type);

          return (
            <button
              key={type}
              type="button"
              disabled={busy || !online}
              aria-label={`${label}: ${count} reactions`}
              aria-pressed={selected}
              onClick={() => void toggleReaction(type)}
              className={cn(
                "flex items-center gap-1 rounded-full",
                "border px-2 py-0.5 text-xs",
                "transition-colors hover:bg-accent",
                selected
                  ? "border-primary/40 bg-primary/10"
                  : "border-border bg-card",
              )}
            >
              <span>{emoji}</span>
              <span>{count}</span>
            </button>
          );
        })}

        {/* Message actions */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Message actions"
              className="h-7 w-7 rounded-full text-muted-foreground"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align={own ? "end" : "start"}
            className="w-44"
          >
            <DropdownMenuItem onSelect={onReply}>
              <Reply className="mr-2 h-4 w-4" />
              Reply
            </DropdownMenuItem>

            <DropdownMenuSub>
              <DropdownMenuSubTrigger
                disabled={busy || !online}
              >
                <SmilePlus className="mr-2 h-4 w-4" />
                React
              </DropdownMenuSubTrigger>

              <DropdownMenuSubContent>
                {REACTIONS.map(({ type, emoji, label }) => (
                  <DropdownMenuItem
                    key={type}
                    onSelect={() => {
                      void toggleReaction(type);
                    }}
                  >
                    <span className="mr-2">{emoji}</span>

                    {label}

                    {hasReaction(type) && (
                      <Check className="ml-auto h-4 w-4 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuItem
              disabled={!message.text}
              onSelect={() => void copyMessage()}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </DropdownMenuItem>

            {own && (
              <>
                <DropdownMenuSeparator />

                <DropdownMenuItem
                  disabled={busy || !online}
                  onSelect={() => {
                    setDraft(message.text ?? "");
                    setMode("edit");
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>

                <DropdownMenuItem
                  disabled={busy || !online}
                  className="text-destructive focus:text-destructive"
                  onSelect={() => setMode("delete")}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </>
            )}

            {!own && (
              <>
                <DropdownMenuSeparator />

                <DropdownMenuItem
                  disabled={busy || !online}
                  className="text-destructive focus:text-destructive"
                  onSelect={() => setReportOpen(true)}
                >
                  <Flag className="mr-2 h-4 w-4" />
                  Report message
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Edit message */}
      <Dialog
        open={mode === "edit"}
        onOpenChange={(open) => {
          if (!open && !busy) setMode(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit message</DialogTitle>
            <DialogDescription>
              Update your previously sent message.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={draft}
            onChange={(event) =>
              setDraft(event.target.value)
            }
            maxLength={5000}
            disabled={busy}
            className="min-h-28 resize-none"
          />

          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setMode(null)}
            >
              Cancel
            </Button>

            <Button
              disabled={
                busy ||
                !online ||
                !draft.trim() ||
                draft.trim() === message.text
              }
              onClick={() => void saveEdit()}
            >
              {busy ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={mode === "delete"}
        onOpenChange={(open) => {
          if (!open && !busy) setMode(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete message?</DialogTitle>

            <DialogDescription>
              This message will be removed from the
              conversation for both participants.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setMode(null)}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={busy || !online}
              onClick={() => void deleteMessage()}
            >
              {busy ? "Deleting..." : "Delete for everyone"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportDialog
        client={client}
        targetId={message.id}
        targetType="message"
        open={reportOpen}
        onOpenChange={setReportOpen}
      />
    </>
  );
}
