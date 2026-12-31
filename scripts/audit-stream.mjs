import { StreamClient } from "@stream-io/node-sdk";
import nextEnv from "@next/env";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

nextEnv.loadEnvConfig(process.cwd(), true);

const apiKey =
  process.env.STREAM_API_KEY ||
  process.env.NEXT_PUBLIC_STREAM_API_KEY;

const apiSecret = process.env.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error("Stream credentials not found in environment.");
  process.exit(1);
}

const client = new StreamClient(apiKey, apiSecret);

async function read(scope, operation) {
  try {
    return await operation();
  } catch (error) {
    console.warn(`Could not retrieve ${scope}.`);

    return {
      unavailable: true,
      status:
        typeof error?.status === "number"
          ? error.status
          : undefined,
    };
  }
}

async function main() {
  const { app } = await client.getApp();

  const report = {
    app: {
      id: app.id,
      name: app.name,
      authenticationChecks: !app.disable_auth_checks,
      permissionChecks: !app.disable_permissions_checks,
      guestUsersDisabled: app.guest_user_creation_disabled,
      grants: app.grants ?? null,
    },
    chat: {},
    video: {},
    feeds: {},
  };

  // Chat channel permissions
  const chatTypes = await read("chat types", () =>
    client.chat.listChannelTypes()
  );

  for (const name of Object.keys(
    chatTypes.channel_types ?? app.channel_configs ?? {}
  )) {
    report.chat[name] = await read(`chat/${name}`, async () => {
      const type = await client.chat.getChannelType({ name });

      return {
        grants: type.grants ?? null,
        typingEvents: type.typing_events,
        readEvents: type.read_events,
        deliveryEvents: type.delivery_events,
        reactions: type.reactions,
        quotes: type.quotes,
        replies: type.replies,
        uploads: type.uploads,
        search: type.search,
        polls: type.polls,
        pushNotifications: type.push_notifications,
        maxMessageLength: type.max_message_length,
      };
    });
  }

  // Video call type permissions
  for (const name of Object.keys(app.call_types ?? {})) {
    report.video[name] = await read(`video/${name}`, async () => {
      const type = await client.video.getCallType({ name });

      return {
        grants: type.grants ?? null,
      };
    });
  }

  // Feed visibility permissions
  const visibilities = [
    "public",
    "visible",
    "followers",
    "members",
    "private",
  ];

  for (const name of visibilities) {
    report.feeds[name] = await read(`feeds/${name}`, async () => {
      const result = await client.feeds.getFeedVisibility({
        name,
      });

      return {
        grants: result.feed_visibility.grants ?? null,
      };
    });
  }

  const outputPath = join(
    tmpdir(),
    "devnexus-stream-audit.json"
  );

  writeFileSync(outputPath, JSON.stringify(report, null, 2));

  console.log("\nStream audit completed.");
  console.log(`Report: ${outputPath}`);
  console.log("No Stream settings were modified.");
}

main().catch(() => {
  console.error("Stream audit failed.");
  process.exitCode = 1;
});