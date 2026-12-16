-- Run AFTER migrations. Illustrative test-mode pricing, not actual charge amounts.
-- Fill in razorpay_plan_id separately after creating your Razorpay test plan.
INSERT INTO public.plans (
  code, name, price_paise, currency, storage_limit_bytes, file_limit_bytes,
  image_limit_bytes, support_daily_limit, ai_daily_limit, semantic_daily_limit,
  web_search_daily_limit, sandbox_daily_limit
) VALUES
  ('standard', 'Standard', 0, 'INR', 104857600, 5242880, 5242880, 5, 0, 0, 0, 0),
  ('premium', 'Premium', 29900, 'INR', 524288000, 20971520, 10485760, 5, 10, 10, 2, 3)
ON CONFLICT (code) DO NOTHING;
