"use client";

import { useState } from "react";
import type { StreamChat } from "stream-chat";
import { Ban, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import { useChat } from "@/providers/chat-provider";
import { useStreamState } from "@/hooks/use-stream-state";

import StartChatButton from "./StartChatButton";

function ConnectedProfileChatAction({
  client,
  recipientId,
}: {
  client: StreamChat;
  recipientId: string;
}) {
  const { toast } = useToast();

  const { userIds } = useStreamState(client.blockedUsers);

  const [pending, setPending] = useState(false);

  const blocked = userIds.includes(recipientId);

  async function unblock() {
    if (pending) return;

    setPending(true);

    try {
      await client.unblockUser(recipientId);

      toast({
        title: "Developer unblocked",
      });
    } catch {
      toast({
        title: "Unable to unblock developer",
        variant: "destructive",
      });
    } finally {
      setPending(false);
    }
  }

  if (!blocked) {
    return <StartChatButton recipientId={recipientId} />;
  }

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => void unblock()}
    >
      {pending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Ban className="mr-2 h-4 w-4" />
      )}

      Unblock
    </Button>
  );
}

export default function ProfileChatAction({
  recipientId,
}: {
  recipientId: string;
}) {
  const { client, userId } = useChat();

  if (!userId || userId === recipientId) return null;

  if (!client) {
    return (
      <Button variant="outline" disabled>
        Message
      </Button>
    );
  }

  return (
    <ConnectedProfileChatAction
      client={client}
      recipientId={recipientId}
    />
  );
}
