"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Channel, StreamChat } from "stream-chat";

import {
  MoreVertical,
  Bell,
  BellOff,
  Ban,
  Flag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useStreamState } from "@/hooks/use-stream-state";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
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

interface ConversationActionsProps {
  client: StreamChat;
  channel: Channel;
  peerId: string;
  peerName: string;
  online: boolean;
}

export default function ConversationActions({
  client,
  channel,
  peerId,
  peerName,
  online,
}: ConversationActionsProps) {
  const router = useRouter();
  const { toast } = useToast();

  const { muteStatus } = useStreamState(channel.state);
  const { userIds } = useStreamState(client.blockedUsers);

  const muted = muteStatus.muted;
  const blocked = userIds.includes(peerId);

  const [busy, setBusy] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  async function toggleMute() {
    if (busy || !online) return;

    setBusy(true);

    try {
      if (muted) {
        await channel.unmute();
      } else {
        await channel.mute();
      }

      toast({
        title: muted
          ? "Conversation unmuted"
          : "Conversation muted",
      });
    } catch {
      toast({
        title: "Unable to update conversation",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock() {
    if (busy || !online) return;

    setBusy(true);

    try {
      if (blocked) {
        await client.unblockUser(peerId);
      } else {
        await client.blockUser(peerId);
      }

      toast({
        title: blocked
          ? `${peerName} unblocked`
          : `${peerName} blocked`,
      });

      setBlockOpen(false);

      if (!blocked) {
        router.replace("/messages");
      }
    } catch {
      toast({
        title: "Unable to update block status",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Conversation options"
          >
            <MoreVertical className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            disabled={busy || !online}
            onSelect={() => void toggleMute()}
          >
            {muted ? (
              <Bell className="mr-2 h-4 w-4" />
            ) : (
              <BellOff className="mr-2 h-4 w-4" />
            )}

            {muted ? "Unmute conversation" : "Mute conversation"}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            disabled={busy || !online}
            onSelect={() => {
              if (blocked) {
                void toggleBlock();
              } else {
                setBlockOpen(true);
              }
            }}
          >
            <Ban className="mr-2 h-4 w-4" />
            {blocked ? "Unblock developer" : "Block developer"}
          </DropdownMenuItem>

          <DropdownMenuItem
            disabled={busy || !online}
            className="text-destructive focus:text-destructive"
            onSelect={() => setReportOpen(true)}
          >
            <Flag className="mr-2 h-4 w-4" />
            Report developer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={blockOpen}
        onOpenChange={(open) => {
          if (!busy) setBlockOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Block {peerName}?
            </DialogTitle>

            <DialogDescription>
              You will stop receiving direct chat activity
              from this developer. You can unblock them
              from their profile.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setBlockOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={busy || !online}
              onClick={() => void toggleBlock()}
            >
              {busy ? "Blocking..." : "Block developer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportDialog
        client={client}
        targetId={peerId}
        targetType="user"
        open={reportOpen}
        onOpenChange={setReportOpen}
      />
    </>
  );
}
