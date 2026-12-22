import { getStreamClient } from "../src/app/server/integrations/stream/client";

async function main() {
  const client = getStreamClient();

  const response = await client.feeds.listFeedGroups();

  console.log("Stream connected successfully");
  console.dir(response, { depth: null });
}

main().catch((error) => {
  console.error("Stream connection failed:", error);
  process.exitCode = 1;
});