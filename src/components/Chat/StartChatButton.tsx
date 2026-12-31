"use client";

import { useRouter } from "next/navigation";

import {
  Loader2,
  MessageCircle,
} from "lucide-react";

import { useAuth } from "@/providers/auth-provider";
import { useApiMutation } from "@/hooks/query-helpers";

import {
  createDirectConversation,
} from "@/services/chat.service";

import { Button } from "@/components/ui/button";

export default function StartChatButton({
  recipientId,
}: {
  recipientId: string;
}) {
  const router = useRouter();
  const { user, isReady } = useAuth();

  const mutation = useApiMutation(
    createDirectConversation,
  );

  if (
    !isReady ||
    !user ||
    user.id === recipientId
  ) {
    return null;
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        className="gap-2"
        disabled={mutation.isPending}
        onClick={() =>
          mutation.mutate(recipientId, {
            onSuccess: (conversation) => {
              router.push(
                `/messages?channel=${encodeURIComponent(
                  conversation.id,
                )}`,
              );
            },
          })
        }
      >
        {mutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MessageCircle className="h-4 w-4" />
        )}

        Message
      </Button>

      {mutation.error && (
        <p className="max-w-48 text-xs text-destructive">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
