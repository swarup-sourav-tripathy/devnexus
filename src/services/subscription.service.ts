import { api, apiPath, json } from "@/lib/api-client";
import type {
  CheckoutData,
  Page,
  Pagination,
  Payment,
  Subscription,
  Usage,
} from "@/types/api";

export const getSubscription = (signal?: AbortSignal) =>
  api<Subscription>("/api/subscription", { signal });
export const getPayments = (params: Pagination = {}, signal?: AbortSignal) =>
  api<Page<Payment>>(apiPath("/api/payments", params), { signal });
export const getUsage = (signal?: AbortSignal) =>
  api<Usage>("/api/usage", { signal });
export const createCheckout = () =>
  api<CheckoutData>("/api/subscription/checkout", json("POST"));
export const cancelSubscription = () =>
  api<Subscription>("/api/subscription/cancel", json("POST"));
