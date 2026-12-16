import { pgEnum } from "drizzle-orm/pg-core";
import { POST_CATEGORIES } from "../../types/content";

export const driveItemType = pgEnum("drive_item_type", ["file", "folder"]);
export const planCode = pgEnum("plan_code", ["standard", "premium"]);
export const subscriptionStatus = pgEnum("subscription_status", [
  "pending",
  "active",
  "cancelled",
  "expired",
]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "captured",
  "failed",
  "refunded",
]);
export const messageRole = pgEnum("message_role", ["user", "assistant"]);
export const usageMetric = pgEnum("usage_metric", [
  "support_queries",
  "ai_requests",
  "semantic_searches",
  "web_searches",
  "sandbox_runs",
]);
export const jobStatus = pgEnum("job_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);
export const reservationStatus = pgEnum("reservation_status", [
  "pending",
  "completed",
  "cancelled",
  "expired",
]);
export const runStatus = pgEnum("run_status", [
  "running",
  "completed",
  "failed",
  "cancelled",
]);
export const postCategory = pgEnum(
  "post_category",
  POST_CATEGORIES
);