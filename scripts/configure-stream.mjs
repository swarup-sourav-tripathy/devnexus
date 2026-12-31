import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StreamClient } from "@stream-io/node-sdk";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), true);

const APP_ID = "1740698";

const CHAT_TYPES = [
  "agent",
  "commerce",
  "gaming",
  "livestream",
  "messaging",
  "team",
];

const VIDEO_TYPES = [
  "agent",
  "audio_call",
  "audio_room",
  "default",
  "development",
  "livestream",
];

const FEED_VISIBILITIES = [
  "public",
  "visible",
  "followers",
  "members",
  "private",
];

const APP_KEEP = new Set([
  "read-roles",
  "search-user",
  "flag-user",
  "mute-user",
]);

const MESSAGE_KEEP = new Set([
  "read-channel",
  "read-channel-members",
  "create-message",
  "create-message-mark",
  "update-message-owner",
  "delete-message-owner",
  "create-reaction",
  "delete-reaction-owner",
  "mute-channel",
  "flag-message",
  "add-links",
  "create-mention",
  "send-custom-event",
]);

const FEED_READ_ONLY = new Set([
  "read-feed",
  "read-feed-owner",
  "read-activities",
  "read-activities-owner",
  "query-feed-members",
  "query-feed-members-owner",
  "query-follows",
  "query-follows-owner",
  "activity-query-votes",
  "activity-query-votes-owner",
]);

const FEED_ROLES = [
  "user",
  "guest",
  "anonymous",
  "feed_follower",
  "feed_member",
  "feed_member_viewer",
];

const UNUSED_CHAT_ROLES = [
  "user",
  "guest",
  "anonymous",
  "channel_member",
];

const VIDEO_ROLES = [
  "user",
  "guest",
  "anonymous",
  "call_member",
  "host",
  "speaker",
];

const apiKey =
  process.env.STREAM_API_KEY ||
  process.env.NEXT_PUBLIC_STREAM_API_KEY;

const apiSecret = process.env.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error("Stream credentials not found.");
  process.exit(1);
}

  const client = new StreamClient(apiKey, apiSecret, {
    timeout: 60000,
  });

const sorted = (values = []) =>
  [...new Set(values)].sort();

const equal = (a, b) =>
  JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

const scopeKey = (scope, name) => `${scope}/${name}`;

function validateApp(app) {
  if (
    String(app.id) !== APP_ID ||
    app.name !== "DevNexus"
  ) {
    throw new Error(
      "Incorrect Stream application. Expected DevNexus."
    );
  }

  if (
    app.disable_auth_checks !== false ||
    app.disable_permissions_checks !== false ||
    app.guest_user_creation_disabled !== true
  ) {
    throw new Error(
      "Authentication and permission checks must be enabled, and guest creation disabled."
    );
  }
}

function validateGrants(grants, scope) {
  if (
    !grants ||
    typeof grants !== "object" ||
    Array.isArray(grants)
  ) {
    throw new Error(`Missing grants: ${scope}`);
  }

  for (const [role, permissions] of Object.entries(grants)) {
    if (
      !Array.isArray(permissions) ||
      permissions.some((permission) => typeof permission !== "string")
    ) {
      throw new Error(
        `Invalid permission format: ${scope}/${role}`
      );
    }
  }

  return grants;
}

function validateScopes(actual, expected, scope) {
  if (!equal(actual, expected)) {
    throw new Error(
      `${scope} types have changed since the audit.`
    );
  }
}

async function getGrants(scope, name) {
  switch (scope) {
    case "app": {
      const { app } = await client.getApp();
      validateApp(app);
      return app.grants;
    }

    case "chat": {
      const response =
        await client.chat.getChannelType({ name });

      return response.grants;
    }

    case "video": {
      const response =
        await client.video.getCallType({ name });

      return response.grants;
    }

    case "feeds": {
      const response =
        await client.feeds.getFeedVisibility({ name });

      return response.feed_visibility.grants;
    }

    default:
      throw new Error(`Unknown scope: ${scope}`);
  }
}

async function readConfiguration() {
  const { app } = await client.getApp();

  validateApp(app);

  const { channel_types } =
    await client.chat.listChannelTypes();

  validateScopes(
    Object.keys(channel_types),
    CHAT_TYPES,
    "Chat"
  );

  validateScopes(
    Object.keys(app.call_types ?? {}),
    VIDEO_TYPES,
    "Video"
  );

  const config = {
    app: app.grants,
    chat: {},
    video: {},
    feeds: {},
  };

  for (const name of CHAT_TYPES) {
    config.chat[name] = await getGrants("chat", name);
  }

  for (const name of VIDEO_TYPES) {
    config.video[name] = await getGrants("video", name);
  }

  for (const name of FEED_VISIBILITIES) {
    config.feeds[name] = await getGrants("feeds", name);
  }

  return config;
}

function buildPlan(config) {
  const plan = [];

  function add(scope, name, currentGrants, policies) {
    const current = validateGrants(
      currentGrants,
      scopeKey(scope, name)
    );

    const before = {};
    const after = {};

    for (const [role, allowed] of Object.entries(policies)) {
      if (!Object.hasOwn(current, role)) {
        continue;
      }

      const previous = sorted(current[role]);

      const next = allowed
        ? previous.filter((permission) => allowed.has(permission))
        : [];

      if (!equal(previous, next)) {
        before[role] = previous;
        after[role] = next;
      }
    }

    if (Object.keys(after).length > 0) {
      plan.push({
        scope,
        name,
        before,
        after,
        originalGrants: current,
      });
    }
  }

  // Application-level permissions
  add("app", ".app", config.app, {
    user: APP_KEEP,
    guest: null,
    anonymous: null,
  });

  // Chat permissions
  for (const name of CHAT_TYPES) {
    const grants = config.chat[name];

    if (name === "messaging") {
      const memberGrants = new Set(
        grants.channel_member ?? []
      );

      const missing = [...MESSAGE_KEEP].filter(
        (permission) => !memberGrants.has(permission)
      );

      if (missing.length > 0) {
        throw new Error(
          `Required messaging permissions missing: ${missing.join(", ")}`
        );
      }

      add("chat", name, grants, {
        user: null,
        guest: null,
        anonymous: null,
        channel_member: MESSAGE_KEEP,
      });
    } else {
      add(
        "chat",
        name,
        grants,
        Object.fromEntries(
          UNUSED_CHAT_ROLES.map((role) => [role, null])
        )
      );
    }
  }

  // Video permissions
  for (const name of VIDEO_TYPES) {
    add(
      "video",
      name,
      config.video[name],
      Object.fromEntries(
        VIDEO_ROLES.map((role) => [role, null])
      )
    );
  }

  // Preserve existing Feed read grants.
  // Feed writes remain controlled by our backend.
  for (const name of FEED_VISIBILITIES) {
    add(
      "feeds",
      name,
      config.feeds[name],
      Object.fromEntries(
        FEED_ROLES.map((role) => [role, FEED_READ_ONLY])
      )
    );
  }

  return plan;
}

function printPlan(plan) {
  const rows = plan.flatMap((entry) =>
    Object.keys(entry.after).map((role) => ({
      scope: scopeKey(entry.scope, entry.name),
      role,
      before: entry.before[role].length,
      after: entry.after[role].length,
      removed:
        entry.before[role].length -
        entry.after[role].length,
    }))
  );

  console.table(rows);

  console.log(
    `Scopes requiring updates: ${plan.length}`
  );

  console.log(
    `Permissions to remove: ${rows.reduce(
      (total, row) => total + row.removed,
      0
    )}`
  );
}

function verifySDKMethods(plan) {
  const methods = {
    app: [client, "updateApp"],
    chat: [client.chat, "updateChannelType"],
    video: [client.video, "updateCallType"],
    feeds: [client.feeds, "updateFeedVisibility"],
  };

  for (const { scope } of plan) {
    const [instance, method] = methods[scope];

    if (typeof instance?.[method] !== "function") {
      throw new Error(
        `Installed Stream SDK does not support ${method}.`
      );
    }
  }
}

async function updateGrants(scope, name, grants) {
  switch (scope) {
    case "app":
      return client.updateApp({ grants });

    case "chat":
      return client.chat.updateChannelType({
        name,
        grants,
      });

    case "video":
      return client.video.updateCallType({
        name,
        grants,
      });

    case "feeds":
      return client.feeds.updateFeedVisibility({
        name,
        grants,
      });

    default:
      throw new Error(`Unknown scope: ${scope}`);
  }
}

function compareGrantMaps(a, b) {
  const roles = new Set([
    ...Object.keys(a),
    ...Object.keys(b),
  ]);

  return [...roles].every((role) =>
    equal(a[role], b[role])
  );
}

async function applyChange(entry, restoring = false) {
  const { scope, name } = entry;

  const source = restoring
    ? entry.after
    : entry.before;

  const target = restoring
    ? entry.before
    : entry.after;

  const current = validateGrants(
    await getGrants(scope, name),
    scopeKey(scope, name)
  );

  const pending = {};

  for (const role of Object.keys(target)) {
    if (equal(current[role], target[role])) {
      continue;
    }

    if (!equal(current[role], source[role])) {
      throw new Error(
        `Permissions changed unexpectedly: ${scopeKey(scope, name)}/${role}`
      );
    }

    pending[role] = target[role];
  }

  if (Object.keys(pending).length === 0) {
    return;
  }

  const expected = {
    ...current,
    ...pending,
  };

  await updateGrants(scope, name, pending);

  const actual = await getGrants(scope, name);

  if (!compareGrantMaps(actual, expected)) {
    throw new Error(
      `Permission verification failed: ${scopeKey(scope, name)}`
    );
  }

  console.log(`Verified: ${scopeKey(scope, name)}`);
}

async function main() {
  const args = process.argv.slice(2);

  const shouldApply =
    args.length === 1 && args[0] === "--apply";

  const shouldRestore =
    args.length === 2 && args[0] === "--restore";

  if (args.length > 0 && !shouldApply && !shouldRestore) {
    console.error(
      "Usage: node scripts/configure-stream.mjs [--apply | --restore <backup-path>]"
    );
    process.exitCode = 1;
    return;
  }

  const config = await readConfiguration();

  // Restore previously saved permissions
  if (shouldRestore) {
    const backup = JSON.parse(
      readFileSync(args[1], "utf8")
    );

    if (
      backup.version !== 1 ||
      String(backup.appId) !== APP_ID ||
      !Array.isArray(backup.plan)
    ) {
      throw new Error("Invalid backup file.");
    }

    const allowedScopes = {
      app: [".app"],
      chat: CHAT_TYPES,
      video: VIDEO_TYPES,
      feeds: FEED_VISIBILITIES,
    };

    for (const entry of backup.plan) {
      if (!allowedScopes[entry.scope]?.includes(entry.name)) {
        throw new Error("Invalid backup scope.");
      }

      validateGrants(entry.before, "backup before");
      validateGrants(entry.after, "backup after");

      if (
        !equal(
          Object.keys(entry.before),
          Object.keys(entry.after)
        )
      ) {
        throw new Error("Invalid backup role entries.");
      }

      for (const role of Object.keys(entry.after)) {
        if (
          !entry.after[role].every((permission) =>
            entry.before[role].includes(permission)
          )
        ) {
          throw new Error("Unexpected backup permissions.");
        }
      }
    }

    verifySDKMethods(backup.plan);

    for (const entry of [...backup.plan].reverse()) {
      await applyChange(entry, true);
    }

    console.log("Permissions restored successfully.");
    return;
  }

  const plan = buildPlan(config);

  if (plan.length === 0) {
    console.log("All permissions are already configured.");
    return;
  }

  printPlan(plan);

  // Default mode: read-only preview
  if (!shouldApply) {
    console.log("\nPREVIEW MODE");
    console.log("No Stream settings were modified.");
    return;
  }

  verifySDKMethods(plan);

  // Back up permissions before applying changes
  const backupPath = join(
    tmpdir(),
    `devnexus-stream-grants-before-${Date.now()}.json`
  );

  writeFileSync(
    backupPath,
    JSON.stringify(
      {
        version: 1,
        appId: APP_ID,
        createdAt: new Date().toISOString(),
        plan,
      },
      null,
      2
    ),
    { flag: "wx" }
  );

  console.log(`\nPermissions backup: ${backupPath}`);

  for (const entry of plan) {
    await applyChange(entry);
  }

  // Final verification
  const updatedConfig = await readConfiguration();

  if (buildPlan(updatedConfig).length !== 0) {
    throw new Error(
      "Final verification found pending permission changes."
    );
  }

  console.log("\nStream configuration completed successfully.");

  console.log(
    "No users, posts, messages, feed groups or ranking configurations were modified."
  );
}

main().catch((error) => {
  let message = String(
    error?.response?.data?.message ??
    error?.message ??
    "Unknown error"
  );

  const credentials = [
    process.env.STREAM_API_KEY,
    process.env.NEXT_PUBLIC_STREAM_API_KEY,
    process.env.STREAM_API_SECRET,
  ];

  for (const credential of credentials) {
    if (credential) {
      message = message.replaceAll(credential, "[REDACTED]");
    }
  }

  console.error("Status:", error?.response?.status ?? error?.statusCode);
  console.error("Error:", message);

  process.exitCode = 1;
});
