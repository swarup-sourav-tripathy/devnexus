import "server-only";

import { getStreamClient } from "./client";
import { ApiError } from "@/app/server/utils/api-error";

const CHAT_CHANNEL_TYPE = "messaging";
const TOKEN_VALIDITY_SECONDS = 60 * 60;

export function generateStreamChatToken(userId: string) {
  const client = getStreamClient();

  return client.generateUserToken({
    user_id: userId,
    validity_in_seconds: TOKEN_VALIDITY_SECONDS,
  });
}

export async function assertChatNotBlocked(
  senderId: string,
  recipientId: string,
) {
  const client = getStreamClient();

  const [sender, recipient] = await Promise.all([
    client.getBlockedUsers({
      user_id: senderId,
    }),
    client.getBlockedUsers({
      user_id: recipientId,
    }),
  ]);

  const isBlocked =
    sender.blocks.some(
      (block) => block.blocked_user_id === recipientId,
    ) ||
    recipient.blocks.some(
      (block) => block.blocked_user_id === senderId,
    );

  if (isBlocked) {
    throw new ApiError(
      403,
      "This conversation is unavailable",
      "CHAT_UNAVAILABLE",
    );
  }
}

export async function getOrCreateDirectChannel(
  senderId: string,
  recipientId: string,
) {
  const client = getStreamClient();

  const channel = client.chat.channel(CHAT_CHANNEL_TYPE);

  const response = await channel.getOrCreate({
    data: {
      created_by_id: senderId,
      members: [
        { user_id: senderId },
        { user_id: recipientId },
      ],
    },
    state: true,
  });

  const memberIds = new Set(
    response.members.map(
      (member) => member.user_id ?? member.user?.id,
    ),
  );

  if (
    !response.channel?.id ||
    response.members.length !== 2 ||
    !memberIds.has(senderId) ||
    !memberIds.has(recipientId)
  ) {
    throw new ApiError(
      403,
      "This conversation is unavailable",
      "CHAT_UNAVAILABLE",
    );
  }

  return {
    id: response.channel.id,
    cid: response.channel.cid,
    type: CHAT_CHANNEL_TYPE,
  };
}
