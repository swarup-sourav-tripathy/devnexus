import { z } from "zod";
import { idSchema, paginationSchema } from "./common.validation";

export const planSchema = z.enum(["standard", "premium"]);
export const subscriptionStatusSchema = z.enum([
  "active",
  "pending",
  "cancelled",
  "expired",
]);
export const subscriptionResponseSchema = z.object({
  plan: planSchema,
  status: subscriptionStatusSchema,
  expiresAt: z.string().datetime({ offset: true }).nullable(),
});

export const paymentsQuerySchema = paginationSchema;

// The existing checkout/cancel services send no request body. If your future
// UI selects a plan, the backend should resolve pricing and currency itself.
export const selectPlanSchema = z
  .object({ plan: z.literal("premium") })
  .strict();

export const checkoutResponseSchema = z.object({
  subscriptionId: z.string().trim().min(1).max(255),
  keyId: z.string().trim().min(1).max(255),
});

// Optional for verifying a subscription checkout response. Not a webhook
// signature validator and not an entitlement update; verification happens on
// the server against provider-issued values.
export const verifySubscriptionPaymentSchema = z
  .object({
    razorpay_payment_id: z.string().min(1).max(255),
    razorpay_subscription_id: z.string().min(1).max(255),
    razorpay_signature: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, "Invalid signature format"),
  })
  .strict();

export const paymentParamsSchema = z.object({ id: idSchema }).strict();
export type SubscriptionResponse = z.infer<typeof subscriptionResponseSchema>;
export type VerifySubscriptionPaymentInput = z.infer<
  typeof verifySubscriptionPaymentSchema
>;
