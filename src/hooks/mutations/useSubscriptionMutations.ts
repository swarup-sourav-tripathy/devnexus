"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import {
  createCheckout,
  cancelSubscription,
} from "@/services/subscription.service";

export const useCreateCheckout = () =>
  useApiMutation(createCheckout, ["subscription"]);
export const useCancelSubscription = () =>
  useApiMutation(cancelSubscription, ["subscription", "usage", "payments"]);
