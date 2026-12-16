import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import {
  paymentStatus,
  planCode,
  subscriptionStatus,
  jobStatus,
} from "./enums";
import { timestamps } from "./shared";

export const plans = pgTable(
  "plans",
  {
    code: planCode("code").primaryKey(),
    name: text("name").notNull(),
    // Demo display price only; create Razorpay Plan in test mode and configure id.
    pricePaise: integer("price_paise").default(0).notNull(),
    currency: text("currency").default("INR").notNull(),
    razorpayPlanId: text("razorpay_plan_id").unique(),
    storageLimitBytes: bigint("storage_limit_bytes", {
      mode: "number",
    }).notNull(),
    fileLimitBytes: bigint("file_limit_bytes", { mode: "number" }).notNull(),
    imageLimitBytes: bigint("image_limit_bytes", { mode: "number" }).notNull(),
    supportDailyLimit: integer("support_daily_limit").notNull(),
    aiDailyLimit: integer("ai_daily_limit").notNull(),
    semanticDailyLimit: integer("semantic_daily_limit").notNull(),
    webSearchDailyLimit: integer("web_search_daily_limit").notNull(),
    sandboxDailyLimit: integer("sandbox_daily_limit").notNull(),
    ...timestamps(),
  },
  (t) => [
    check(
      "plans_nonnegative_ck",
      sql`
    ${t.pricePaise} >= 0 AND ${t.storageLimitBytes} >= 0 AND ${t.fileLimitBytes} >= 0 AND ${t.imageLimitBytes} >= 0
    AND ${t.supportDailyLimit} >= 0 AND ${t.aiDailyLimit} >= 0 AND ${t.semanticDailyLimit} >= 0
    AND ${t.webSearchDailyLimit} >= 0 AND ${t.sandboxDailyLimit} >= 0
  `,
    ),
    check(
      "plans_standard_ai_disabled_ck",
      sql`${t.code} <> 'standard' OR (
    ${t.aiDailyLimit} = 0 AND ${t.semanticDailyLimit} = 0 AND ${t.webSearchDailyLimit} = 0 AND ${t.sandboxDailyLimit} = 0
  )`,
    ),
  ],
).enableRLS();

// Standard is the fallback plan; an absent active paid subscription is valid.
// Records are historical Razorpay subscription attempts and renewals.
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    plan: planCode("plan")
      .notNull()
      .references(() => plans.code),
    status: subscriptionStatus("status").default("pending").notNull(),
    providerSubscriptionId: text("provider_subscription_id").unique(),
    providerStatus: text("provider_status"),
    currentPeriodStart: timestamp("current_period_start", {
      withTimezone: true,
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
    ...timestamps(),
  },
  (t) => [
    index("subscriptions_user_status_idx").on(t.userId, t.status),
    uniqueIndex("subscriptions_one_active_uq")
      .on(t.userId)
      .where(sql`${t.status} = 'active'`),
    check("subscriptions_paid_plan_ck", sql`${t.plan} = 'premium'`),
    check(
      "subscriptions_active_period_ck",
      sql`${t.status} <> 'active' OR (${t.providerSubscriptionId} IS NOT NULL AND ${t.expiresAt} IS NOT NULL)`,
    ),
    check(
      "subscriptions_period_ck",
      sql`${t.currentPeriodStart} IS NULL OR ${t.expiresAt} IS NULL OR ${t.expiresAt} > ${t.currentPeriodStart}`,
    ),
  ],
).enableRLS();

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Derive payment owner from its subscription (avoid a duplicated owner field).
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => subscriptions.id, { onDelete: "cascade" }),
    providerPaymentId: text("provider_payment_id").notNull().unique(),
    providerInvoiceId: text("provider_invoice_id"),
    amountPaise: integer("amount_paise").notNull(),
    currency: text("currency").default("INR").notNull(),
    status: paymentStatus("status").default("pending").notNull(),
    providerStatus: text("provider_status"),
    ...timestamps(),
  },
  (t) => [
    index("payments_subscription_idx").on(t.subscriptionId, t.createdAt),
    check("payments_amount_ck", sql`${t.amountPaise} >= 0`),
  ],
).enableRLS();

// Record only after signature verification against raw request body.
// Process event idempotently in the same DB transaction as business updates.
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    eventType: text("event_type").notNull(),
    status: jobStatus("status").default("pending").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    lastError: text("last_error"),
  },
  (t) => [
    uniqueIndex("webhook_events_provider_event_uq").on(t.provider, t.eventId),
    index("webhook_events_status_idx").on(t.status, t.receivedAt),
  ],
).enableRLS();
