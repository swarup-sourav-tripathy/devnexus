import "server-only";

import { eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { profiles } from "@/db/schema";

import { ApiError } from "../utils/api-error";

import {
  generateStreamChatToken,
  assertChatNotBlocked,
  getOrCreateDirectChannel,
} from "../integrations/stream/chat";

import {
  upsertStreamUsers,
} from "../integrations/stream/user";

const profileSelection = {
  id: profiles.id,
  username: profiles.username,
  avatarUrl: profiles.avatarUrl,
};

export async function createChatToken(userId: string) {
  const [profile] = await db
    .select(profileSelection)
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (!profile) {
    throw new ApiError(
      404,
      "Profile not found",
      "PROFILE_NOT_FOUND",
    );
  }

  const apiKey = process.env.STREAM_API_KEY;

  if (!apiKey) {
    throw new ApiError(
      503,
      "Chat service unavailable",
      "CHAT_UNAVAILABLE",
    );
  }

  await upsertStreamUsers([
    {
      id: profile.id,
      name: profile.username,
      avatarUrl: profile.avatarUrl,
    },
  ]);

  return {
    apiKey,
    userId: profile.id,
    token: generateStreamChatToken(profile.id),
  };
}

export async function createDirectConversation(
  senderId: string,
  recipientId: string,
) {
  if (senderId === recipientId) {
    throw new ApiError(
      400,
      "You cannot message yourself",
      "SELF_CHAT_NOT_ALLOWED",
    );
  }

  const participants = await db
    .select(profileSelection)
    .from(profiles)
    .where(
      inArray(profiles.id, [senderId, recipientId]),
    );

  const sender = participants.find(
    (profile) => profile.id === senderId,
  );

  const recipient = participants.find(
    (profile) => profile.id === recipientId,
  );

  if (!sender) {
    throw new ApiError(
      404,
      "Profile not found",
      "PROFILE_NOT_FOUND",
    );
  }

  if (!recipient) {
    throw new ApiError(
      404,
      "Developer not found",
      "RECIPIENT_NOT_FOUND",
    );
  }

  await upsertStreamUsers(
    [sender, recipient].map((profile) => ({
      id: profile.id,
      name: profile.username,
      avatarUrl: profile.avatarUrl,
    })),
  );

  await assertChatNotBlocked(senderId, recipientId);

  return getOrCreateDirectChannel(
    senderId,
    recipientId,
  );
}
