import { setTimeout as delay } from "node:timers/promises";

import { getStreamClient } from "../src/app/server/integrations/stream/client";

import {
  STREAM_FEED_GROUPS,
  STREAM_GLOBAL_FEED_ID,
  STREAM_SYSTEM_USER_ID,
} from "../src/app/server/integrations/stream/config";

async function main() {
  const client = getStreamClient();

  // Internal owner of shared community and topic feeds.
  await client.upsertUsers([
    {
      id: STREAM_SYSTEM_USER_ID,
      name: "DevNexus",
    },
  ]);

  await client.feeds.getOrCreateFeedGroup({
    id: STREAM_FEED_GROUPS.TOPIC,
    activity_selectors: [
      {
        type: "current_feed",
      },
    ],
    default_visibility: "public",
  });

  await client.feeds.getOrCreateFeedGroup({
    id: STREAM_FEED_GROUPS.COMMUNITY,
    activity_selectors: [
      {
        type: "current_feed",
      },
    ],
    default_visibility: "public",
  });

  // Feed group configuration can take time to propagate.
  console.log("Waiting for feed group configuration...");
  await delay(30_000);

  await client.feeds
    .feed(
      STREAM_FEED_GROUPS.COMMUNITY,
      STREAM_GLOBAL_FEED_ID,
    )
    .getOrCreate({
      user_id: STREAM_SYSTEM_USER_ID,
      data: {
        name: "DevNexus Community",
        visibility: "public",
      },
    });

  const response = await client.feeds.listFeedGroups();

  console.log("Stream setup completed successfully");
  console.log("Available groups:", Object.keys(response.groups));
}

main().catch((error) => {
  console.error("Stream setup failed:", error);
  process.exitCode = 1;
});