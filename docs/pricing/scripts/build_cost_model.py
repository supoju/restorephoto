#!/usr/bin/env python3
"""Build the canonical cost-model.csv with strictly 9 columns per row.
All notes/values that contain commas or double quotes are csv-quoted.

04A build script. Sources:
  - pricing-contract.md (one-time packs baseline §3, §8, §9, §10)
  - monthly-subscription-pricing-proposal.md (current: monthly + annual subscriptions)
  - stage-1-pricing-and-entitlement-contract.md (Stage 1 live catalog + R9 credit-unit rule)
  - scripts/{recompute,crosscheck,semantic_negative_tests}.py

Subscription additions:
  - monthly_tier/* rows (Starter/Standard/Family monthly + annual)
  - modeled_stress_case_monthly/* rows (Heavy HD-premium full-use)
  - modeled_stress_case_annual/* rows (Heavy HD-premium full-use)
  - unit_econ/free_trial_* rows (one-time trial cost analysis)
  - input/free_trial_cap_per_ip (current free cadence = 1/IP one-time; Owner 2026-08-21
    rejected weekly refresh; weekly + monthly + recurring cadence all superseded)
  - guardrail/subscription_no_rollover + guardrail/credit_debit_table

Stage 1 (R9 credit-unit repair 2026-09-02):
  - pricing_tier/stage1_* rows: live Stage 1 catalog values
    (credits_granted = advertised_max_SD_restorations × 5)
  - pricing_breakeven/stage1_baseline / stage1_stress / stage1_modeled_stress_case
    rows: conservative HD-premium worst-mix margins per plan
  - pricing_tier/stage1_mutation_guard sentinel rows: read by crosscheck.py
    to enforce that 3-credit Small Pack cannot pass the up-to-3-SD claim
"""
import csv

HEADER = ["section","item","variable_name","value","unit","formula","evidence_type","source","notes"]

ROWS = [
    # section, item, variable_name, value, unit, formula, evidence_type, source, notes
    # ---------- INPUTS ----------
    ("input","model_choice","model_id","fal-ai/codeformer","enum","fixed","FACT","owner-decisions-v2","PRD §10.1 locked candidate"),
    ("input","model_unit_price","model_unit_price_usd_per_MP","0.0021","USD/MP","fixed","FACT","https://fal.ai/models/fal-ai/codeformer (retrieved 2026-08-18T11:51Z)",'per page text "$0.0021 per megapixel"'),
    ("input","billing_axis","billing_axis","UNKNOWN","enum","UNCONFIRMED","UNKNOWN","fal.ai/models/fal-ai/codeformer","page does not explicitly state input vs output billed; MP axis is sensitivity only — never user billing fact (R2 gate P0#5)"),
    ("input","min_charge","min_charge_usd","UNKNOWN","USD","UNCONFIRMED","UNKNOWN","fal.ai/models/fal-ai/codeformer","no public minimum charge observed in retrieved page"),
    ("input","retry_failure_billing","retry_counted","UNKNOWN","boolean","UNCONFIRMED","UNKNOWN","fal.ai/models/fal-ai/codeformer","no explicit per-retry charge policy in retrieved page"),
    ("input","queue_or_webhook","queue_cost","UNKNOWN","USD/job","UNCONFIRMED","UNKNOWN","fal.ai/pricing queue/webhook line","R2: enter as $0.001/job worst-case reserve in §8.5"),
    ("input","model_license","license_status","UNCONFIRMED","enum","UNCONFIRMED","HYPOTHESIS","fal license badge 'Check model page' + upstream sczhou/CodeFormer LICENSE","non-commercial upstream; must close by 苏盾 04B written confirmation or switch model pre-paid-live"),
    ("input","moderation_endpoint","moderation_endpoint","openai_omni_moderation_latest","enum","fixed","FACT","PRD §9.3","official endpoint per PRD; current pricing FACT = $0/call (public free tier as of 2026-08-18)"),
    ("input","moderation_unit_cost","moderation_unit_cost","0","USD/call","=0","FACT","https://platform.openai.com/docs/guides/moderation (retrieved 2026-08-18)","public free tier confirmed; kept as reserve row for policy-change defense"),
    ("input","moderation_max_image_bytes","moderation_max_image_bytes","20971520","bytes","fixed","FACT","PRD §9.3","20MB cap per PRD"),
    ("input","storage_provider","storage_provider","R2","enum","fixed","FACT","candidate stack","PRD §12; R2 candidate rate = $0.015/GB-month; entered as reserve per-job"),
    ("input","storage_per_job_MB_image","storage_per_job_MB_image","3.6","MB","ASSUMPTION","ASSUMPTION","industry PNG compression reference","used for retention estimate; reserve $0.0000054/job at 24h"),
    ("input","storage_retention_hours","storage_retention_hours","24","hours","ASSUMPTION","ASSUMPTION","PRD §7 retention pending Owner (OD-06/07)","24h default before deletion"),
    ("input","storage_per_job_reserve_usd","storage_per_job_reserve_usd","0.0000054","USD/job","=0.0036*0.015/1000*1","DERIVED","R2 candidate rate","0.0036 GB * $0.015/GB-month * 1 day / 30 = $0.0000054/job worst-case"),
    ("input","cdn_egress","cdn_egress","0","USD/GB","=0","FACT","R2 public egress + signed URL","signed URLs = $0 egress; kept as reserve row for policy-change defense"),
    ("input","payment_provider","payment_provider","Stripe","enum","fixed","FACT","candidate stack","PRD §12; Stripe live = NOT_AUTHORIZED pre-Owner G3"),
    ("input","stripe_charge_pct","stripe_charge_pct","0.029","fraction","fixed","FACT","Stripe public pricing","US default"),
    ("input","stripe_charge_fixed_usd","stripe_charge_fixed_usd","0.30","USD","fixed","FACT","Stripe public pricing","US default"),
    ("input","refund_rate_assumed","refund_rate_assumed","0.02","fraction","ASSUMPTION","ASSUMPTION","explicit v0 stress assumption; not industry fact","replace with measured rate after first paid month; PROPOSAL_04B owns window"),
    ("input","chargeback_rate_assumed","chargeback_rate_assumed","0.005","fraction","ASSUMPTION","ASSUMPTION","explicit v0 stress assumption","Stripe $15 fee per chargeback modeled in stress row only"),
    ("input","chargeback_fee_usd","chargeback_fee_usd","15.00","USD","ASSUMPTION","ASSUMPTION","Stripe public chargeback fee","applied only in stress scenario; not in baseline"),
    ("input","support_rate_assumed","support_rate_assumed","0.01","fraction","ASSUMPTION","ASSUMPTION","explicit v0 stress assumption","added to pack stress overhead"),
    ("input","fraud_rate_assumed","fraud_rate_assumed","0.01","fraction","ASSUMPTION","ASSUMPTION","explicit v0 stress assumption","tracked separately; entered as $0.003 per pack in §8.5"),
    ("input","fraud_review_cost_usd_per_pack","fraud_review_cost_usd","0.003","USD","=0.01*0.30","ASSUMPTION","v0 reserve","$0.30 Stripe fixed * 1% fraud = $0.003/pack worst-case reserve"),
    ("input","job_fail_rate_assumed","job_fail_rate_assumed","0.05","fraction","ASSUMPTION","ASSUMPTION","PRD §6.2 + Refini 100% refund hint","retry 1x per OD-23; still fail after retry = no charge + no quota consume"),
    ("input","retry_budget_per_job","retry_budget_per_job","1","count","fixed","FACT","PRD §6.2","1x retry on failure"),
    ("input","expected_retry_rate","expected_retry_rate","0.10","fraction","ASSUMPTION","ASSUMPTION","R2 benchmark dimension split","expected 10% retries = $6.08 * 1.10 = $6.69 expected budget"),
    ("input","hard_retry_cap_per_call","hard_retry_cap_per_call","2","count","ASSUMPTION","ASSUMPTION","R2 benchmark dimension split","hard cap 2 retries per call = $12.15 worst budget"),
    ("input","paid_live_precondition","paid_live_precondition","fail_closed","enum","FACT","FACT","PRD §10.4 + §16.3","BA1 + 苏盾 written license confirmation = gate"),
    ("input","free_capped_precondition","free_capped_precondition","fail_closed","enum","FACT","FACT","PRD §9.6 + §13.2","hard blocked; 苏盾 04B to set numeric thresholds"),
    ("input","rate_limit_per_ip_per_hour","rate_limit_per_ip_per_hour","20","jobs","ASSUMPTION","ASSUMPTION","PRD §9.6 default","subject to 苏盾 04B numeric review"),
    ("input","hard_cap_per_ip_per_day","hard_cap_per_ip_per_day","100","jobs","ASSUMPTION","ASSUMPTION","PRD §9.6 default","enforced before credits grant"),
    ("input","session_concurrency_cap","session_concurrency_cap","2","jobs","ASSUMPTION","ASSUMPTION","PRD §9.6 default","excess = queue"),
    ("input","abuse_token_ttl_seconds","abuse_token_ttl_seconds","1800","seconds","fixed","FACT","R2 §4 abuse token design","30 minutes; auto-expire + per-job rotation; no persistent fingerprint"),
    ("input","free_daily_cap_per_ip","free_daily_cap_per_ip","3","jobs","ASSUMPTION","ASSUMPTION","historical reference (previous 3/day cadence)","superseded by input/free_trial_cap_per_ip=1; not the current entitlement"),
    ("input","free_weekly_cap_per_ip","free_weekly_cap_per_ip","1","previews","ASSUMPTION","ASSUMPTION","historical reference (previous 1/week cadence)","superseded by input/free_trial_cap_per_ip=1; not the current entitlement"),
    ("input","free_weekly_period_days","free_weekly_period_days","7","days","ASSUMPTION","ASSUMPTION","historical reference (previous weekly reset window)","no reset: one-time trial never refreshes; superseded by free_trial_cap_per_ip=1"),
    ("input","free_trial_cap_per_ip","free_trial_cap_per_ip","1","previews","ASSUMPTION","ASSUMPTION","Owner 2026-08-21 one-time trial direction","current free cadence = 1 free preview per IP lifetime (no login; no refresh; no weekly/monthly/recurring reset); only generation_succeeded counts once"),
    ("input","free_output_max_dim_px","free_output_max_dim_px","1024","px","ASSUMPTION","ASSUMPTION","industry norm","watermark applied; HD download locked"),
    ("input","free_to_paid_trigger","free_to_paid_trigger","signup_or_subscribe","enum","FACT","FACT","PRD §5.2 + §17 + owner-build-and-billing-override-2026-08-19.md","paid trigger = user chooses monthly/annual subscription; generation_succeeded = debit event (NOT download)"),
    ("input","free_credit_cost_for_hd","free_credit_cost_for_hd","BLOCKED","enum","FACT","FACT","PRD §6.2","locked; cannot download HD without active subscription"),
    ("input","billing_event_for_charge","billing_event_for_charge","generation_succeeded","enum","FACT","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §1","ONLY `generation_succeeded` (durable output exists) triggers credit consume; download_clicked/re-download/signed_url_ready/preview_started do NOT"),
    ("input","debit_idempotency_key","debit_idempotency_key","job_id","enum","FACT","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §3","CreditTransaction.idempotency_key = job_id; one successful generation debits at most once"),
    # R2 gate P1#1: device_fingerprint_* rows removed entirely; replaced by abuse_token_ttl above.
    # ---------- SCENARIOS ----------
    # gate P1#3: rename `free_512_2x` -> `free_512_input_2x_1024_output` to remove
    # the mixed 1x/2x semantics ("512² output 1x" vs "1024² output 2x" in same row).
    ("scenario","free_512_input_2x_1024_output","billable_MP","1.049","MP","=(1024*1024)/1000000","DERIVED","FACT","free preview default = 512² input at 2x upscale -> 1024² final output (= 1.049 MP)"),
    ("scenario","free_512_input_2x_1024_output","«redacted:fal_…»","0.002203","USD","=1.049*0.0021","DERIVED","FACT","output-MP sensitivity (NOT user billing fact); final-output dimension = 1024²"),
    ("scenario","free_512_input_2x_1024_output","«redacted:fal_…»","0.002203","USD","=max(1.049,1)*0.0021","DERIVED","FACT","min-1MP-floor sensitivity (same as output here)"),
    ("scenario","paid_sd_1024_2x","billable_MP","4.194","MP","=(2048*2048)/1000000","DERIVED","FACT","paid SD default = 1024 input -> 2048 output at 2x"),
    ("scenario","paid_sd_1024_2x","fal_cost_usd_output_axis","0.008808","USD","=4.194*0.0021","DERIVED","FACT","output-MP sensitivity (canonical scenario)"),
    ("scenario","paid_sd_1024_2x","fal_cost_usd_input_axis","0.002202","USD","=(4.194/4)*0.0021","DERIVED","FACT","input-MP sensitivity (would be lower if fal billed input)"),
    ("scenario","paid_sd_1024_2x","fal_cost_usd_min1_axis","0.008808","USD","=max(4.194,1)*0.0021","DERIVED","FACT","min-1MP-floor sensitivity (same as output here)"),
    ("scenario","paid_hd_1024_2x","billable_MP","4.194","MP","=(2048*2048)/1000000","DERIVED","FACT","paid HD default = 1024 input -> 2048 output at 2x"),
    ("scenario","paid_hd_1024_2x","fal_cost_usd_output_axis","0.008808","USD","=4.194*0.0021","DERIVED","FACT","output-MP sensitivity (canonical scenario)"),
    ("scenario","paid_hd_1024_2x","fal_cost_usd_input_axis","0.002202","USD","=(4.194/4)*0.0021","DERIVED","FACT","input-MP sensitivity"),
    ("scenario","paid_hd_1024_2x","fal_cost_usd_min1_axis","0.008808","USD","=max(4.194,1)*0.0021","DERIVED","FACT","min-1MP-floor sensitivity"),
    ("scenario","paid_hd_2048_2x","billable_MP","16.777","MP","=(4096*4096)/1000000","DERIVED","FACT","paid HD premium = 2048 input -> 4096 output at 2x"),
    ("scenario","paid_hd_2048_2x","fal_cost_usd_output_axis","0.035232","USD","=16.777*0.0021","DERIVED","FACT","premium tier; only when user opts into 4096 output"),
    ("scenario","paid_hd_2048_2x","fal_cost_usd_input_axis","0.008808","USD","=(16.777/4)*0.0021","DERIVED","FACT","input-MP sensitivity"),
    ("scenario","paid_hd_2048_2x","fal_cost_usd_min1_axis","0.035232","USD","=max(16.777,1)*0.0021","DERIVED","FACT","min-1MP-floor sensitivity"),
    ("scenario","paid_xhd_2048_4x","billable_MP","67.109","MP","=(8192*8192)/1000000","DERIVED","FACT","paid XHD 4x upscale = 2048 input -> 8192 output at 4x; NOT in default tiers"),
    ("scenario","paid_xhd_2048_4x","fal_cost_usd_output_axis","0.140929","USD","=67.109*0.0021","DERIVED","FACT","edge case; not in default tiers"),
    ("scenario","paid_xhd_2048_4x","fal_cost_usd_input_axis","0.035232","USD","=(67.109/4)*0.0021","DERIVED","FACT","input-MP sensitivity"),
    ("scenario","paid_xhd_2048_4x","fal_cost_usd_min1_axis","0.140929","USD","=max(67.109,1)*0.0021","DERIVED","FACT","min-1MP-floor sensitivity"),
    # ---------- UNIT ECONOMICS ----------
    ("unit_econ","free_user_cost_per_attempt_model_only","free_user_cost_model_usd","0.002203","USD","=1.049*0.0021","DERIVED","FACT","free user = 1x preview 1024 long side"),
    ("unit_econ","free_user_cost_per_attempt_total","free_user_cost_total_usd","0.002203","USD","=model+0+0","DERIVED","FACT+ASSUMPTION","queue/moderation/storage treated $0 pre-pilot"),
    ("unit_econ","free_daily_cost_per_ip","free_daily_cost_per_ip_usd","0.006609","USD","=3*0.002203","DERIVED","FACT","3 successful free previews x $0.002203"),
    ("unit_econ","paid_sd_cost_per_call","paid_sd_cost_usd","0.008808","USD","=4.194*0.0021","DERIVED","FACT","paid SD per-call model cost (output axis sensitivity)"),
    ("unit_econ","paid_hd_default_cost_per_call","paid_hd_default_cost_usd","0.008808","USD","=4.194*0.0021","DERIVED","FACT","paid HD default per-call (1024 input 2x = 2048 output)"),
    ("unit_econ","paid_hd_premium_cost_per_call","paid_hd_premium_cost_usd","0.035232","USD","=16.777*0.0021","DERIVED","FACT","paid HD premium (4096 output) only when user opts in"),
    ("unit_econ","stripe_fee_at_$2.99","stripe_fee_2_99_usd","0.3867","USD","=2.99*0.029+0.30","DERIVED","FACT","exact 0.3867"),
    ("unit_econ","stripe_fee_at_$7.99","stripe_fee_7_99_usd","0.5317","USD","=7.99*0.029+0.30","DERIVED","FACT","exact 0.5317"),
    ("unit_econ","stripe_fee_at_$19.99","stripe_fee_19_99_usd","0.8797","USD","=19.99*0.029+0.30","DERIVED","FACT","exact 0.8797"),
    # R2 gate P1#6: stripe_fee_at_$9.99 row removed (Pass = NOT_OFFERED)
    # R2 gate P1#6: stripe_fee_at_$15/$5/$7 rows removed (single-credit sensitivities misleading)
    # ---------- GUARDRAILS ----------
    ("guardrail","watermark_policy","watermark_policy","free_only","enum","FACT","FACT","market observation","watermark on free preview only"),
    ("guardrail","hard_block","hard_block","compliant_landing","enum","FACT","FACT","PRD §5.5 + §15.3","unlimited/100% free/always free banned; Pass/30-day/monthly banned (R2)"),
    ("guardrail","job_fail_no_charge","job_fail_no_charge","TRUE","boolean","FACT","FACT","PRD §6.2","failed/timed_out/rejected = no charge AND no free quota consume (R2 §12)"),
    ("guardrail","billing_event_for_charge_guardrail","billing_event_for_charge","generation_succeeded","enum","FACT","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §1","ONLY `generation_succeeded` triggers consume; download_clicked/re-download/signed_url_ready do NOT"),
    ("guardrail","debit_trigger_event","debit_trigger_event","generation_succeeded","enum","FACT","FACT","owner-build-and-billing-override-2026-08-19.md §1","canonical debit event = generation_succeeded (durable output exists); idempotent; download/re-download/signed URL regeneration debit zero"),
    ("guardrail","zero_debit_states","zero_debit_states","failed_or_timed_out_or_rejected_or_moderation_rejected","enum","FACT","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §2","failed/timed_out/rejected/moderation-rejected debit zero AND never consume free quota"),
    ("guardrail","download_no_debit","download_no_debit","TRUE","boolean","FACT","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §1","download_clicked is product/analytics event only; does NOT write CreditTransaction; ledger shows no duplicate debit"),
    ("guardrail","monthly_subscription_status","monthly_subscription_status","PROPOSAL_PENDING_OWNER_CURRENT","enum","FACT","FACT","owner-pricing-codeformer-direction-2026-08-19.md §1","monthly subscription = current Owner direction; not promoted to ACTIVE until Owner dated signoff"),
    ("guardrail","one_time_packs_status","one_time_packs_status","RETIRED","enum","FACT","FACT","owner-pricing-codeformer-direction-2026-08-19.md §1","one-time packs = RETIRED; not current option; CSV fields retained for audit + rollback path"),
    ("guardrail","moderation_unavailable_action","moderation_unavailable_action","fail_closed","enum","FACT","FACT","PRD §9.5","moderation down = block; route to manual queue"),
    ("guardrail","refund_window_days","refund_window_days","PROPOSAL_04B","enum","PROPOSAL_04B","PROPOSAL_04B","R2 §10 + 04B","no concrete days in this contract; 苏盾 04B owns"),
    ("guardrail","credit_balance_cap","credit_balance_cap","1000","credits","ASSUMPTION","ASSUMPTION","defensive cap","alert at 950"),
    ("guardrail","refund_rate_alarm_pct","refund_rate_alarm_pct","5","pct","ASSUMPTION","ASSUMPTION","monthly alarm threshold","owner decides action"),
    ("guardrail","chargeback_rate_alarm_pct","chargeback_rate_alarm_pct","1","pct","ASSUMPTION","ASSUMPTION","monthly alarm threshold","owner decides action"),
    ("guardrail","paid_live_requires_owner_explicit","paid_live_requires_owner_explicit","TRUE","boolean","FACT","FACT","PRD §13.3 + §16.3","Stripe live = Owner G3 + OD-37"),
    ("guardrail","benchmark_requires_owner_explicit","benchmark_requires_owner_explicit","TRUE","boolean","FACT","FACT","PRD §16 BA1 row","BA1 silent default = NOT_AUTHORIZED"),
    ("guardrail","domain_purchase_requires_owner","domain_purchase_requires_owner","TRUE","boolean","FACT","FACT","PRD §13.3","never self-decide"),
    ("guardrail","no_public_index_requires_owner","no_public_index_requires_owner","TRUE","boolean","FACT","FACT","PRD §13.3 + §16.3","GSC/Bing/IndexNow owner-gated"),
    ("guardrail","no_paid_live_call","no_paid_live_call","TRUE","boolean","FACT","FACT","PRD §10.4 + §16.3","paid-live before license written confirmation = BLOCKED"),
    ("guardrail","device_fingerprint_banned","device_fingerprint_banned","TRUE","boolean","FACT","FACT","PRD §7 + R2 P1#1","no persistent fingerprint; only short-lived HttpOnly abuse token"),
    # ---------- PRICING TIERS ----------
    ("pricing_tier","free","free_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","this run candidate","owner-acceptance required before Stripe live; one-time free trial = current Owner 2026-08-21 direction"),
    ("pricing_tier","free","free_quota_attempts_per_ip_lifetime","1","jobs","ASSUMPTION","ASSUMPTION","current cadence = 1/IP one-time trial (Owner 2026-08-21 direction)","one-time free trial quota; counts only generation_succeeded; never refreshes (no weekly/monthly/recurring reset)"),
    ("pricing_tier","free","free_quota_attempts_per_week_per_ip","1","jobs","ASSUMPTION","ASSUMPTION","historical reference (previous 1/week cadence)","superseded by free_trial_cap_per_ip=1; not the current entitlement"),
    ("pricing_tier","free","free_quota_attempts_per_day_per_ip","3","jobs","ASSUMPTION","ASSUMPTION","historical reference (previous 3/day cadence) retained for audit","superseded by free_trial_cap_per_ip=1; not the current entitlement"),
    ("pricing_tier","free","free_quota_counter_field","free_trial_succeeded_total","enum","fixed","FACT","PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §1 + owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md §1-§2","only succeeded events count once per IP lifetime; failed/timed_out/rejected/moderation-rejected/cancelled-before-provider never count; re-download never counts"),
    ("pricing_tier","free","free_output_max_dim_px","1024","px","ASSUMPTION","ASSUMPTION","industry norm for preview","watermark on free preview only"),
    ("pricing_tier","free","free_to_paid_trigger","signup_or_subscribe","enum","FACT","FACT","PRD §5.2 + §17 + owner-build-and-billing-override-2026-08-19.md","paid trigger = user chooses monthly/annual subscription; generation_succeeded = debit event (NOT download)"),
    # One-time packs = RETIRED (Owner 2026-08-19 direction). Fields retained for audit + rollback.
    ("pricing_tier","packs","pack_small_count","3","credits","FACT","FACT","RecolorLife observed ($2.99/3)","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_small_price_usd","2.99","USD","ASSUMPTION","ASSUMPTION","RecolorLife parity","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_medium_count","12","credits","FACT","FACT","RecolorLife observed ($7.99/12)","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_medium_price_usd","7.99","USD","ASSUMPTION","ASSUMPTION","RecolorLife parity","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_family_count","35","credits","FACT","FACT","RecolorLife observed ($19.99/35)","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_family_price_usd","19.99","USD","ASSUMPTION","ASSUMPTION","RecolorLife parity","historical reference; RETIRED — not current"),
    ("pricing_tier","packs","pack_status","RETIRED","enum","OWNER_DIRECTION","OWNER_DIRECTION","owner-pricing-codeformer-direction-2026-08-19.md §1","one-time packs = RETIRED; monthly subscription = current direction; pack fields retained for audit + rollback"),
    # R2 gate P0#2: Pass = NOT_OFFERED — change enum + drop price/count
    ("pricing_tier","pass","pass_status","NOT_OFFERED","enum","R2_REPAIR","R2_REPAIR","R2 gate P0#2","economic inversion + strength-tier conflict + §5.5 risk; deleted (no schema fields)"),
    ("pricing_tier","business","business_status","NOT_IMPLEMENTED","enum","FACT","FACT","Skill 03-pricing + PRD §16","only Contact / Waitlist; do not advertise buyable tier"),
    ("pricing_tier","enterprise","enterprise_status","NOT_IMPLEMENTED","enum","FACT","FACT","PRD §16","Contact / Waitlist"),
    ("pricing_tier","lifetime","lifetime_status","NOT_OFFERED","enum","FACT","FACT","Skill 03-pricing","long LTV risk; not offered"),
    ("pricing_tier","free_trial_paid","free_trial_paid_status","NOT_OFFERED","enum","FACT","FACT","PRD §5.5","Free preview replaces it"),
    # ---------- BENCHMARK (R2: 4-dimension split) ----------
    ("benchmark","sample_count_min","unique_sample_count_min","23","images","FACT","FACT","PRD §3 evidence ledger","cross-category minimum (locked); can be raised in BA1"),
    ("benchmark","max_iterations","max_iterations","5","iterations","ASSUMPTION","ASSUMPTION","industry norm for hyperparam tuning","v0 max 5 iterations per model variant"),
    ("benchmark","variants","variants","3","variants","ASSUMPTION","ASSUMPTION","fal-ai/codeformer + up to 2 alternates","BA1 must explicitly name alternates"),
    ("benchmark","quality_runs","quality_runs","1","runs","ASSUMPTION","ASSUMPTION","R2 §9 split","primary run per sample × iter × variant; NOT mixed with retry"),
    ("benchmark","reliability_repeats","reliability_repeats","2","repeats","ASSUMPTION","ASSUMPTION","R2 §9 split","statistical repeat minimum; independent of retry"),
    ("benchmark","expected_retry_rate","expected_retry_rate","0.10","fraction","ASSUMPTION","ASSUMPTION","R2 §9 split","expected 10% retries in normal operation"),
    ("benchmark","hard_retry_cap_per_call","hard_retry_cap_per_call","2","count","ASSUMPTION","ASSUMPTION","R2 §9 split","hard cap retries per call for worst-case budget"),
    ("benchmark","unit_cost_scenario","unit_cost_scenario","output_mp","enum","ASSUMPTION","ASSUMPTION","output-MP axis baseline sensitivity","owner-acceptance required for any other axis"),
    ("benchmark","unit_cost_usd","unit_cost_usd","0.008808","USD","=4.194*0.0021","DERIVED","FACT","per-call cost at paid_sd_1024_2x (1024 input -> 2048 output at 2x); canonical unit for budget math"),
    ("benchmark","per_sample_unit_cost","per_sample_unit_cost_usd","0.008808","USD","=unit_cost_usd","DERIVED","FACT","single call cost"),
    ("benchmark","per_sample_with_retry","per_sample_with_retry_usd","0.017616","USD","=unit_cost_usd*(1+retry_factor)","DERIVED","FACT","1 call + 1 retry per OD-23"),
    ("benchmark","quality_total_calls","quality_total_calls","345","calls","=23*5*3*1","DERIVED","FACT","R2 §9: samples*iters*variants*quality_runs"),
    ("benchmark","quality_cost_usd","quality_cost_usd","3.04","USD","=345*0.008808","DERIVED","FACT","R2 §9 quality base"),
    ("benchmark","reliability_total_calls","reliability_total_calls","690","calls","=345*2","DERIVED","FACT","R2 §9: quality_total * reliability_repeats"),
    ("benchmark","reliability_cost_usd","reliability_cost_usd","6.08","USD","=690*0.008808","DERIVED","FACT","R2 §9 reliability base"),
    ("benchmark","expected_budget_usd","expected_budget_usd","6.69","USD","=6.08*(1+0.10)","DERIVED","FACT","R2 §9 expected with retry_rate=0.10"),
    ("benchmark","hard_cap_budget_usd","hard_cap_budget_usd","18.23","USD","=690*(1+2)*0.008808","DERIVED","FACT","R2 §9 hard cap: reliability_total * (1+hard_retry_cap_per_call) * unit_cost = 690*3*0.008808 = $18.23"),
    ("benchmark","benchmark_owner_gate","gate_name","BA1","enum","FACT","FACT","PRD §16","not equivalent to G2"),
    ("benchmark","benchmark_silent_default","benchmark_silent_default","NOT_AUTHORIZED","enum","FACT","FACT","PRD §16","BA1 silent default = not authorized"),
    ("benchmark","no_paid_live_call","no_paid_live_call","TRUE","boolean","FACT","FACT","PRD §10.4 + §16.3","paid-live before license written confirmation = BLOCKED"),
    ("benchmark","budget_basis_note","budget_basis_note","DERIVED_FROM_QUALITY_RELIABILITY_EXPECTED_HARDCAP","enum","FACT","FACT","internal","do not change without recomputing reliability_cost_usd + expected_budget_usd + hard_cap_budget_usd"),
    # ---------- PRICING BREAKEVEN BASELINE ----------
    ("pricing_breakeven","breakeven_check","small_3_sd_margin_pct","86.18","pct","=((2.99-0.3867-3*0.008808)/2.99)*100","DERIVED","internal_recompute","3 SD credits all run; pack is 86.18% margin baseline"),
    ("pricing_breakeven","breakeven_check","small_3_hd_margin_pct","86.18","pct","=((2.99-0.3867-3*0.008808)/2.99)*100","DERIVED","internal_recompute","3 HD credits all run; same SD/HD cost at default input size"),
    ("pricing_breakeven","breakeven_check","small_3_hd_premium_margin_pct","83.53","pct","=((2.99-0.3867-3*0.035232)/2.99)*100","DERIVED","internal_recompute","3 HD-premium (4096 output) all run"),
    ("pricing_breakeven","breakeven_check","medium_12_sd_margin_pct","92.02","pct","=((7.99-0.5317-12*0.008808)/7.99)*100","DERIVED","internal_recompute","12 SD credits all run"),
    ("pricing_breakeven","breakeven_check","medium_12_hd_margin_pct","92.02","pct","=((7.99-0.5317-12*0.008808)/7.99)*100","DERIVED","internal_recompute","12 HD credits all run"),
    ("pricing_breakeven","breakeven_check","medium_12_hd_premium_margin_pct","88.05","pct","=((7.99-0.5317-12*0.035232)/7.99)*100","DERIVED","internal_recompute","12 HD-premium (4096) all run"),
    ("pricing_breakeven","breakeven_check","family_35_sd_margin_pct","94.06","pct","=((19.99-0.8797-35*0.008808)/19.99)*100","DERIVED","internal_recompute","35 SD credits all run"),
    ("pricing_breakeven","breakeven_check","family_35_hd_margin_pct","94.06","pct","=((19.99-0.8797-35*0.008808)/19.99)*100","DERIVED","internal_recompute","35 HD credits all run"),
    ("pricing_breakeven","breakeven_check","family_35_hd_premium_margin_pct","89.43","pct","=((19.99-0.8797-35*0.035232)/19.99)*100","DERIVED","internal_recompute","35 HD-premium (4096) all run"),
    # R2 gate P0#2 + P1#6: removed pass_30_40_*, single_7.99_*, paid_15_*, paid_5_*, paid_7_* rows
    # ---------- PRICING BREAKEVEN MODELED STRESS CASE (previously complete_cogs_worst_case) ----------
    # gate P0#2: rename `complete_cogs_worst_case` -> `modeled_stress_case`
    # gate P0#1: include retry_cost = credits * unit_cost * expected_retry_rate
    # modeled_stress_case_margin = (revenue - stripe - credits*fal - retry_cost
    #     - 0.02*rev - 0.01*rev - 0.005*(rev+15) - 0.001*credits - 0.0000054*credits - 0.005*rev - 0.003) / revenue
    # retry_cost = credits * HD_PREMIUM * 0.10
    ("pricing_breakeven","modeled_stress_case","small_3_hd_premium_modeled_stress_margin_pct","76.47","pct","=((2.99-0.3867-3*0.035232-3*0.035232*0.10-0.0598-0.0299-0.0895-0.003-0.0000162-0.01495-0.003)/2.99)*100","DERIVED","internal_recompute","gate P0#1+#2 (historical): retry fal cost (credits*unit*retry_rate) + refund/support/chargeback/R2/Queue/Ops/Fraud reserves on HD-premium; renamed from complete_cogs_worst_case"),
    ("pricing_breakeven","modeled_stress_case","medium_12_hd_premium_modeled_stress_margin_pct","82.40","pct","=((7.99-0.5317-12*0.035232-12*0.035232*0.10-0.1598-0.0799-0.1095-0.012-0.0000648-0.03995-0.003)/7.99)*100","DERIVED","internal_recompute","modeled stress case on Medium HD-premium with retry fal cost"),
    ("pricing_breakeven","modeled_stress_case","family_35_hd_premium_modeled_stress_margin_pct","84.25","pct","=((19.99-0.8797-35*0.035232-35*0.035232*0.10-0.3998-0.1999-0.1745-0.035-0.000189-0.09995-0.003)/19.99)*100","DERIVED","internal_recompute","modeled stress case on Family HD-premium with retry fal cost"),
    # historical complete_cogs_worst_case rows removed (renamed to modeled_stress_case)
    # ---------- PRICING BREAKEVEN STRESS ----------
    # kept only the refund/support/chargeback stress rows (no retry_cost, no Queue/R2/Ops/Fraud here — those are in modeled_stress_case above)
    # Retry-cost positive mutation target lives here: expected_retry_rate 0.10 -> 0.20 must DROP modeled_stress_case margins
    ("pricing_breakeven","stress","small_3_hd_premium_stress_margin_pct","77.52","pct","=((2.99-0.3867-3*0.035232-0.1797)/2.99)*100","DERIVED","internal_recompute","refund2+support1+chargeback0.5 stress + HD-premium (no Pass, no retry_cost)"),
    ("pricing_breakeven","stress","medium_12_hd_premium_stress_margin_pct","83.62","pct","=((7.99-0.5317-12*0.035232-0.3547)/7.99)*100","DERIVED","internal_recompute","refund2+support1+chargeback0.5 stress + HD-premium (no Pass, no retry_cost)"),
    ("pricing_breakeven","stress","family_35_hd_premium_stress_margin_pct","85.56","pct","=((19.99-0.8797-35*0.035232-0.7746)/19.99)*100","DERIVED","internal_recompute","refund2+support1+chargeback0.5 stress + HD-premium (no Pass, no retry_cost)"),
    # pass_30_40_*_stress removed (NOT_OFFERED)
    # ---------- MONTHLY + ANNUAL SUBSCRIPTION TIERS (current Owner direction) ----------
    # free_weekly_* rows live in `input` section (current cadence parameters).
    ("monthly_tier","starter_monthly","starter_monthly_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","Owner 2026-08-19 direction","Starter monthly tier; owner-acceptance required before Stripe live"),
    ("monthly_tier","starter_monthly","starter_monthly_price_usd","4.99","USD","ASSUMPTION","ASSUMPTION","Owner 2026-08-19 direction","$4.99/mo Starter tier; 17% off annual = $49.99/yr"),
    ("monthly_tier","starter_monthly","starter_monthly_display_credits","100","credits","ASSUMPTION","ASSUMPTION","Owner 2026-08-19 direction","100 display credits/mo (= 20 SD / 10 HD / 5 HD-premium at 5/10/20 successful-generation debit)"),
    ("monthly_tier","starter_monthly","starter_monthly_period_days","30","days","ASSUMPTION","ASSUMPTION","monthly billing cycle (current direction)","30-day period (not 28/31); reset on subscription start day"),
    ("monthly_tier","starter_monthly","starter_monthly_rollover","none","enum","FACT","FACT","no-rollover policy","monthly subscription credits do NOT roll over; balance resets to display_credits on refresh"),
    ("monthly_tier","starter_monthly","starter_monthly_concurrency_cap","4","jobs","ASSUMPTION","ASSUMPTION","paid concurrency","4 concurrent jobs for paid monthly subscribers (vs 2 for free)"),
    ("monthly_tier","starter_monthly","starter_monthly_daily_download_cap","50","downloads","ASSUMPTION","ASSUMPTION","defensive daily-download cap","defensive cap on daily downloads per account; excess queues"),
    ("monthly_tier","standard_monthly","standard_monthly_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","current monthly direction","Standard monthly tier; recommended default"),
    ("monthly_tier","standard_monthly","standard_monthly_price_usd","9.99","USD","ASSUMPTION","ASSUMPTION","industry parity","$9.99/mo Standard tier; 17% off annual = $99.99/yr"),
    ("monthly_tier","standard_monthly","standard_monthly_display_credits","250","credits","ASSUMPTION","ASSUMPTION","2.5x Starter (industry parity)","250 display credits/mo (= 50 SD / 25 HD / 12 HD-premium at 5/10/20 per successful-generation debit)"),
    ("monthly_tier","standard_monthly","standard_monthly_period_days","30","days","ASSUMPTION","ASSUMPTION","monthly billing cycle (current direction)","30-day period"),
    ("monthly_tier","standard_monthly","standard_monthly_rollover","none","enum","FACT","FACT","no-rollover policy","monthly subscription credits do NOT roll over"),
    ("monthly_tier","standard_monthly","standard_monthly_concurrency_cap","4","jobs","ASSUMPTION","ASSUMPTION","paid concurrency","4 concurrent jobs for paid monthly subscribers"),
    ("monthly_tier","standard_monthly","standard_monthly_daily_download_cap","50","downloads","ASSUMPTION","ASSUMPTION","defensive daily-download cap","defensive cap on daily downloads per account"),
    ("monthly_tier","family_monthly","family_monthly_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","current monthly direction","Family monthly tier; anchor tier"),
    ("monthly_tier","family_monthly","family_monthly_price_usd","19.99","USD","ASSUMPTION","ASSUMPTION","RecolorLife parity + Imagy Pro+","$19.99/mo Family tier; 17% off annual = $199.99/yr"),
    ("monthly_tier","family_monthly","family_monthly_display_credits","800","credits","ASSUMPTION","ASSUMPTION","8x Starter (industry parity)","800 display credits/mo (= 160 SD / 80 HD / 40 HD-premium at 5/10/20 per successful-generation debit)"),
    ("monthly_tier","family_monthly","family_monthly_period_days","30","days","ASSUMPTION","ASSUMPTION","monthly billing cycle (current direction)","30-day period"),
    ("monthly_tier","family_monthly","family_monthly_rollover","none","enum","FACT","FACT","no-rollover policy","monthly subscription credits do NOT roll over"),
    ("monthly_tier","family_monthly","family_monthly_concurrency_cap","4","jobs","ASSUMPTION","ASSUMPTION","paid concurrency","4 concurrent jobs for paid monthly subscribers"),
    ("monthly_tier","family_monthly","family_monthly_daily_download_cap","50","downloads","ASSUMPTION","ASSUMPTION","defensive daily-download cap","defensive cap on daily downloads per account"),
    # per-image debit table (5:10:20 simple ratio)
    ("monthly_tier","credit_debit_table","credit_debit_sd","5","credits","ASSUMPTION","ASSUMPTION","debit table","SD 2048^2 download = 5 display credits (1x baseline)"),
    ("monthly_tier","credit_debit_table","credit_debit_hd","10","credits","ASSUMPTION","ASSUMPTION","debit table","HD 2048^2 download = 10 display credits (2x baseline; higher fal resource + 1.5x COGS buffer)"),
    ("monthly_tier","credit_debit_table","credit_debit_hd_premium","20","credits","ASSUMPTION","ASSUMPTION","debit table","HD-premium 4096^2 download = 20 display credits (4x baseline; MP 4x of SD)"),
    ("monthly_tier","credit_debit_table","credit_debit_ratio","5:10:20","enum","FACT","FACT","debit table","1:2:4 simple integer ratio; non-deceptive (visible on pricing page)"),
    # annual tier prices (10-month price for 12-month period = 17% off)
    ("monthly_tier","annual_discount","annual_discount_pct","0.17","fraction","ASSUMPTION","ASSUMPTION","annual cycle","10-month price for 12-month period; Imagy/RestorePhoto parity"),
    ("monthly_tier","annual_discount","annual_discount_ratio","10_for_12","enum","ASSUMPTION","ASSUMPTION","annual cycle","pay 10 months get 12 months; 17% off annual subscriptions"),
    ("monthly_tier","starter_annual","starter_annual_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","annual cycle","Starter annual tier = $49.99/yr = $4.17/mo effective"),
    ("monthly_tier","starter_annual","starter_annual_price_usd","49.99","USD","ASSUMPTION","ASSUMPTION","annual cycle","$49.99/yr; 17% off monthly equivalent ($4.99 x 12 = $59.88)"),
    ("monthly_tier","starter_annual","starter_annual_display_credits","1200","credits","ASSUMPTION","ASSUMPTION","annual cycle","1200 credits/yr (= 100/mo; no monthly refresh for annual; reset on subscription anniversary)"),
    ("monthly_tier","starter_annual","starter_annual_period_days","365","days","ASSUMPTION","ASSUMPTION","annual cycle","365-day period"),
    ("monthly_tier","starter_annual","starter_annual_rollover","none","enum","FACT","FACT","no-rollover policy","annual credits do NOT roll over; reset on subscription anniversary"),
    ("monthly_tier","standard_annual","standard_annual_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","annual cycle","Standard annual = $99.99/yr = $8.33/mo effective"),
    ("monthly_tier","standard_annual","standard_annual_price_usd","99.99","USD","ASSUMPTION","ASSUMPTION","annual cycle","$99.99/yr; 17% off monthly equivalent ($9.99 x 12 = $119.88)"),
    ("monthly_tier","standard_annual","standard_annual_display_credits","3000","credits","ASSUMPTION","ASSUMPTION","annual cycle","3000 credits/yr (= 250/mo)"),
    ("monthly_tier","standard_annual","standard_annual_period_days","365","days","ASSUMPTION","ASSUMPTION","annual cycle","365-day period"),
    ("monthly_tier","standard_annual","standard_annual_rollover","none","enum","FACT","FACT","no-rollover policy","annual credits do NOT roll over"),
    ("monthly_tier","family_annual","family_annual_status","PROPOSAL_PENDING_OWNER","enum","ASSUMPTION","ASSUMPTION","annual cycle","Family annual = $199.99/yr = $16.67/mo effective"),
    ("monthly_tier","family_annual","family_annual_price_usd","199.99","USD","ASSUMPTION","ASSUMPTION","annual cycle","$199.99/yr; 17% off monthly equivalent ($19.99 x 12 = $239.88)"),
    ("monthly_tier","family_annual","family_annual_display_credits","9600","credits","ASSUMPTION","ASSUMPTION","annual cycle","9600 credits/yr (= 800/mo)"),
    ("monthly_tier","family_annual","family_annual_period_days","365","days","ASSUMPTION","ASSUMPTION","annual cycle","365-day period"),
    ("monthly_tier","family_annual","family_annual_rollover","none","enum","FACT","FACT","no-rollover policy","annual credits do NOT roll over"),
    # recheck pass 2: modeled_stress_case_monthly (Heavy HD-premium 100% utilization worst case)
    # Heavy formula: revenue - stripe - n*HD_PREMIUM - retry_cost(n*HD_PREMIUM*0.10) - refund(2%) - support(1%) - chargeback(0.5%*(rev+15)) - queue(0.001*n) - r2(0.0000054*n) - ops(0.5%*rev) - fraud(0.003)
    ("pricing_breakeven","modeled_stress_case_monthly","starter_monthly_modeled_stress_margin_pct","81.54","pct","=((4.99-0.4447-5*0.035232-5*0.035232*0.10-0.0998-0.0499-0.0999-0.005-0.000027-0.02495-0.003)/4.99)*100","DERIVED","internal_recompute","current Heavy scenario: 100% utilization on HD-premium; retry fal cost + refund/support/chargeback/R2/Queue/Ops/Fraud reserves"),
    ("pricing_breakeven","modeled_stress_case_monthly","standard_monthly_modeled_stress_margin_pct","84.54","pct","=((9.99-0.5897-12*0.035232-12*0.035232*0.10-0.1998-0.0999-0.1249-0.012-0.0000648-0.04995-0.003)/9.99)*100","DERIVED","internal_recompute","current Heavy scenario: 12 HD-premium all run; full reserves"),
    ("pricing_breakeven","modeled_stress_case_monthly","family_monthly_modeled_stress_margin_pct","83.25","pct","=((19.99-0.8797-40*0.035232-40*0.035232*0.10-0.3998-0.1999-0.1749-0.040-0.000216-0.09995-0.003)/19.99)*100","DERIVED","internal_recompute","current Heavy scenario: 40 HD-premium all run; full reserves"),
    # recheck pass 3: modeled_stress_case_annual (Heavy HD-premium 100% utilization; 12 months x)
    ("pricing_breakeven","modeled_stress_case_annual","starter_annual_modeled_stress_margin_pct","87.57","pct","=((49.99-1.7497-60*0.035232-60*0.035232*0.10-0.9998-0.4999-0.3249-0.060-0.000324-0.24995-0.003)/49.99)*100","DERIVED","internal_recompute","annual cycle + §8.1 annual Heavy: 60 HD-premium all year (5/mo x 12); full reserves"),
    ("pricing_breakeven","modeled_stress_case_annual","standard_annual_modeled_stress_margin_pct","87.00","pct","=((99.99-3.1997-144*0.035232-144*0.035232*0.10-1.9998-0.9999-0.5749-0.144-0.0007776-0.49995-0.003)/99.99)*100","DERIVED","internal_recompute","current annual Heavy: 144 HD-premium all year (12/mo x 12); full reserves"),
    ("pricing_breakeven","modeled_stress_case_annual","family_annual_modeled_stress_margin_pct","83.37","pct","=((199.99-6.0997-480*0.035232-480*0.035232*0.10-3.9998-1.9999-1.0749-0.480-0.002592-0.99995-0.003)/199.99)*100","DERIVED","internal_recompute","current annual Heavy: 480 HD-premium all year (40/mo x 12); full reserves"),
    # recheck pass 4: unit_econ/free_trial_* (current one-time trial cadence cost analysis)
    ("unit_econ","free_trial_cost_per_call","free_trial_cost_per_call_usd","0.002203","USD","=1.049*0.0021","DERIVED","FACT","free one-time trial: 1024^2 1x output = 1.049 MP at $0.0021/MP = $0.002203/call"),
    ("unit_econ","free_trial_cost_per_ip","free_trial_cost_per_ip_usd","0.002203","USD","=1*0.002203","DERIVED","FACT","1 free preview per IP one-time = $0.002203/IP total (no refresh; no recurring cost)"),
    ("unit_econ","free_trial_yearly_cost_per_ip","free_trial_yearly_cost_per_ip_usd","0.002203","USD","=1*0.002203","DERIVED","FACT","one-time trial = single $0.002203/IP; identical to per-IP lifetime cost ceiling (no recurring cadence)"),
    ("unit_econ","free_trial_cost_per_1m_ips_total","free_trial_cost_1m_ips_total_usd","2203","USD","=1000000*0.002203","DERIVED","FACT","abuse ceiling: 1M unique IPs each consuming one trial = $2,203.00 total (no recurrence possible; cost ceiling is one-shot)"),
    ("unit_econ","free_trial_cost_per_1m_ips_monthly","free_trial_cost_1m_ips_monthly_usd","2203","USD","=1000000*0.002203","DERIVED","FACT","one-time trial = no recurring monthly; monthly ceiling = total ceiling when measured in the same month = $2,203.00 (compare: prior 3/day = $201,025/month = $2,412,300/year 1M IPs; prior 1/week = $9,549/month = $114,585/year 1M IPs; prior 1/day = $67,008/month = $804,095/year 1M IPs)"),
    ("unit_econ","free_trial_cost_per_100k_ips_monthly","free_trial_cost_100k_ips_monthly_usd","220.30","USD","=100000*0.002203","DERIVED","FACT","abuse ceiling: 100k IPs one-time = $220.30/month"),
    # Stripe fee for current price points (kept explicit for cross-check)
    ("unit_econ","stripe_fee_at_$4.99","stripe_fee_4_99_usd","0.4447","USD","=4.99*0.029+0.30","DERIVED","FACT","Stripe fee for Starter monthly $4.99"),
    ("unit_econ","stripe_fee_at_$9.99","stripe_fee_9_99_usd","0.5897","USD","=9.99*0.029+0.30","DERIVED","FACT","Stripe fee for Standard monthly $9.99"),
    ("unit_econ","stripe_fee_at_$49.99","stripe_fee_49_99_usd","1.7497","USD","=49.99*0.029+0.30","DERIVED","FACT","annual cycle Stripe fee for Starter annual $49.99 (1 transaction/year)"),
    ("unit_econ","stripe_fee_at_$99.99","stripe_fee_99_99_usd","3.1997","USD","=99.99*0.029+0.30","DERIVED","FACT","annual cycle Stripe fee for Standard annual $99.99"),
    ("unit_econ","stripe_fee_at_$199.99","stripe_fee_199_99_usd","6.0997","USD","=199.99*0.029+0.30","DERIVED","FACT","annual cycle Stripe fee for Family annual $199.99"),
    # Free cadence comparison rows (current 1/IP one-time vs prior 3/day + 1/week; transparency)
    ("unit_econ","free_cadence_comparison","three_per_day_per_ip_yearly_usd","2.4123","USD","=365*3*0.002203","DERIVED","FACT","historical baseline: 3 free previews/day/IP = $2.41/IP/year"),
    ("unit_econ","free_cadence_comparison","one_per_week_per_ip_yearly_usd","0.1146","USD","=52*1*0.002203","DERIVED","FACT","intermediate: 1 free preview/week/IP = $0.11/IP/year (52 weeks/year)"),
    ("unit_econ","free_cadence_comparison","one_per_ip_lifetime_usd","0.002203","USD","=1*0.002203","DERIVED","FACT","current (Owner 2026-08-21): 1 free preview per IP one-time = $0.002203/IP lifetime (no recurring refresh)"),
    ("unit_econ","free_cadence_comparison","trial_vs_three_per_day_reduction_pct","99.91","pct","=((2.4123-0.002203)/2.4123)*100","DERIVED","FACT","cost reduction: 1/IP one-time vs previous 3/day = 99.91% lower per-IP lifetime cost ceiling"),
    ("unit_econ","free_cadence_comparison","trial_vs_one_per_week_reduction_pct","98.08","pct","=((0.1146-0.002203)/0.1146)*100","DERIVED","FACT","cost reduction: 1/IP one-time vs previous 1/week = 98.08% lower per-IP lifetime cost ceiling"),
    # Subscription guardrails
    ("guardrail","subscription_no_rollover","subscription_no_rollover","TRUE","boolean","FACT","FACT","no-rollover policy","monthly + annual subscription credits do NOT roll over; reset on period refresh"),
    ("guardrail","subscription_proration_policy","subscription_proration_policy","PROPOSAL_04B","enum","PROPOSAL_04B","PROPOSAL_04B","current monthly/annual cancel policy","monthly cancel = no proration by default v0; annual cancel = PROPOSAL_04B (苏盾 + 当地法律约束)"),
    ("guardrail","credit_debit_table","credit_debit_table","5_10_20","enum","FACT","FACT","current monthly proposal §5.1 debit mapping","SD=5, HD=10, HD-premium=20 display credits per successful generation (durable output); simple integer ratio (1:2:4); idempotent via job_id"),
    ("guardrail","paid_monthly_concurrency_cap","paid_monthly_concurrency_cap","4","jobs","ASSUMPTION","ASSUMPTION","current monthly proposal §7.3","paid monthly subscribers get 4 concurrent jobs (vs 2 for free); abuse limits unchanged"),
    ("guardrail","paid_account_daily_download_cap","paid_account_daily_download_cap","50","downloads","ASSUMPTION","ASSUMPTION","current monthly proposal §7.3 defensive cap","defensive cap on daily downloads per paid account; excess queues"),
    # ---------- BENCHMARK SUMMARY ----------
    ("benchmark_summary","benchmark_target","identity_similarity_threshold_min","TBD","score","UNKNOWN","UNKNOWN","03A must freeze","owner-approved before paid-live"),
    ("benchmark_summary","benchmark_target","hallucination_rate_max","TBD","ratio","UNKNOWN","UNKNOWN","03A must freeze","set after pilot"),
    ("benchmark_summary","benchmark_target","multi_face_consistency_min","TBD","score","UNKNOWN","UNKNOWN","03A must freeze","set after pilot"),
    # ---------- CROSS-INPUT ----------
    ("cross_input","cross_input","refund_window_days","CROSS_INPUT_04B","enum","FACT","FACT","control/tasks/04b-compliance-security-analysis-2026-08-18.md","04B 苏盾 owns refund policy; v0 placeholder only — no concrete numbers in contract (R2 P1#3)"),
    ("cross_input","cross_input","stripe_tax_enabled","CROSS_INPUT_04B","enum","FACT","FACT","control/tasks/04b-compliance-security-analysis-2026-08-18.md","04B 苏盾 owns Stripe Tax"),
    ("cross_input","cross_input","model_license_written_confirmation","CROSS_INPUT_04B","enum","FACT","FACT","control/tasks/04b-compliance-security-analysis-2026-08-18.md","paid-live blocked until written confirmation"),
    ("cross_input","cross_input","training_use_statement","CROSS_INPUT_04B","enum","FACT","FACT","control/tasks/04b-compliance-security-analysis-2026-08-18.md","user-photo training claim belongs to 04B"),
    ("cross_input","cross_input","retention_hours","CROSS_INPUT_04B","enum","FACT","FACT","control/tasks/04b-compliance-security-analysis-2026-08-18.md","PRD §7 default 24h pending Owner OD-06/07"),
    # R2: removed refund_rate_alarm_action_owner + cross_input "7/30 days" specific numbers; all replaced by PROPOSAL_04B pointer
    # ---------- STAGE 1 LIVE CATALOG (R9 credit-unit repair 2026-09-02) ----------
    # Live Stage 1 plan catalog values. Separate from pricing_tier/packs/* (RETIRED historical audit rows).
    # credit_grant_rule = advertised_max_SD_restorations * 5. Stage 1 debit table = 5 SD / 10 HD / 20 HD-premium (monthly_tier/credit_debit_*).
    ("pricing_tier","stage1_free","free_credits_granted","1","credits","=1*5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule: 1 advertised SD × 5 debit = 1 trial credit (SD-only output)"),
    ("pricing_tier","stage1_pack_small","pack_small_price_usd","4.99","USD","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","$4.99 / pack; published price"),
    ("pricing_tier","stage1_pack_small","pack_small_advertised_max_SD","3","restorations","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","Up to 3 restorations (all-SD ceiling)"),
    ("pricing_tier","stage1_pack_small","pack_small_credits_granted","15","credits","=3*5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule: advertised_max_SD × 5 = 3 × 5 = 15"),
    ("pricing_tier","stage1_pack_small","pack_small_max_SD_jobs_at_all_SD","3","jobs","=15/5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","15 credits / 5 debit = 3 SD jobs"),
    ("pricing_tier","stage1_pack_family","pack_family_price_usd","14.99","USD","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","$14.99 / pack; published price"),
    ("pricing_tier","stage1_pack_family","pack_family_advertised_max_SD","15","restorations","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","Up to 15 restorations (all-SD ceiling)"),
    ("pricing_tier","stage1_pack_family","pack_family_credits_granted","75","credits","=15*5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule: advertised_max_SD × 5 = 15 × 5 = 75"),
    ("pricing_tier","stage1_pack_family","pack_family_max_SD_jobs_at_all_SD","15","jobs","=75/5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","75 credits / 5 debit = 15 SD jobs"),
    ("pricing_tier","stage1_sub_starter_monthly","sub_starter_monthly_price_usd","7.99","USD","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","$7.99/mo; published price"),
    ("pricing_tier","stage1_sub_starter_monthly","sub_starter_monthly_advertised_max_SD","12","restorations","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","Up to 12 restorations / month (all-SD ceiling)"),
    ("pricing_tier","stage1_sub_starter_monthly","sub_starter_monthly_credits_granted","60","credits","=12*5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule: advertised_max_SD × 5 = 12 × 5 = 60"),
    ("pricing_tier","stage1_sub_starter_monthly","sub_starter_monthly_max_SD_jobs_at_all_SD","12","jobs","=60/5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","60 credits / 5 debit = 12 SD jobs"),
    ("pricing_tier","stage1_sub_starter_monthly","sub_starter_monthly_period_days","30","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","30-day billing cycle"),
    ("pricing_tier","stage1_sub_standard_monthly","sub_standard_monthly_price_usd","14.99","USD","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","$14.99/mo; published price"),
    ("pricing_tier","stage1_sub_standard_monthly","sub_standard_monthly_advertised_max_SD","50","restorations","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","Up to 50 restorations / month (all-SD ceiling)"),
    ("pricing_tier","stage1_sub_standard_monthly","sub_standard_monthly_credits_granted","250","credits","=50*5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule: advertised_max_SD × 5 = 50 × 5 = 250"),
    ("pricing_tier","stage1_sub_standard_monthly","sub_standard_monthly_max_SD_jobs_at_all_SD","50","jobs","=250/5","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","250 credits / 5 debit = 50 SD jobs"),
    ("pricing_tier","stage1_sub_standard_monthly","sub_standard_monthly_period_days","30","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","30-day billing cycle"),
    ("pricing_tier","stage1_pack_expiry","pack_small_expiry_days","365","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.1","pack_small remaining credits expire 12 months after durable successful server-side grant"),
    ("pricing_tier","stage1_pack_expiry","pack_family_expiry_days","365","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.1","pack_family remaining credits expire 12 months after durable successful server-side grant"),
    ("pricing_tier","stage1_pack_expiry","pack_small_expiry_policy_status","PACK_EXPIRY_SPECIFIED","enum","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4","authority-only Pack expiry rule"),
    ("pricing_tier","stage1_pack_expiry","pack_family_expiry_policy_status","PACK_EXPIRY_SPECIFIED","enum","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4","authority-only Pack expiry rule"),
    ("pricing_tier","stage1_pack_expiry","pack_small_pre_purchase_disclosure_required","TRUE","boolean","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.3","purchase disclosure required"),
    ("pricing_tier","stage1_pack_expiry","pack_family_pre_purchase_disclosure_required","TRUE","boolean","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.3","purchase disclosure required"),
    ("pricing_tier","stage1_pack_expiry","pack_pre_expiry_notice_required","TRUE","boolean","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.4","pre-expiry notice required"),
    ("pricing_tier","stage1_pack_expiry","pack_grant_clock","successful_pack_grant_timestamp","enum","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.2","server-side grant timestamp only"),
    ("pricing_tier","stage1_sub_expiry","sub_starter_monthly_expiry_days","null","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.1","subscription credits do not use the Pack expiry rule"),
    ("pricing_tier","stage1_sub_expiry","sub_standard_monthly_expiry_days","null","days","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §4.1","subscription credits do not use the Pack expiry rule"),
    ("guardrail","pack_expiry_disallowed_clocks","pack_expiry_disallowed_clocks","checkout_redirect_client_reference_id_browser_time_frontend_expires_at","enum","FACT","FACT","stage-1-pricing-and-entitlement-contract.md §4.2","disallowed grant-clock sources"),
    ("pricing_tier","stage1_credit_grant_rule","credit_grant_formula","advertised_max_SD_times_5","enum","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","single internal credit unit across every artifact"),
    # ---------- STAGE 1 PRICING BREAKEVEN (R9 conservative HD-premium worst-mix) ----------
    # Conservative cost check: every advertised output charged at HD-premium per-output cost.
    # This is a lower bound on realistic margin (SD per-call $0.008808 < HD-premium $0.035232).
    # Stage 1 modeled_stress_case = baseline + retry_cost + refund/support/chargeback/queue/r2/ops/fraud reserves
    # retry_cost = n_outputs * $0.035232 * 0.10
    ("pricing_breakeven","stage1_baseline","stage1_small_3_pack_baseline_hd_premium_margin_pct","88.97","pct","=((4.99-0.4447-3*0.035232)/4.99)*100","DERIVED","internal_recompute","R9 baseline: Small Pack $4.99 / 3 outputs at HD-premium worst-mix"),
    ("pricing_breakeven","stage1_baseline","stage1_family_15_pack_baseline_hd_premium_margin_pct","91.57","pct","=((14.99-0.7347-15*0.035232)/14.99)*100","DERIVED","internal_recompute","R9 baseline: Family Pack $14.99 / 15 outputs at HD-premium worst-mix"),
    ("pricing_breakeven","stage1_baseline","stage1_starter_12_monthly_baseline_hd_premium_margin_pct","88.05","pct","=((7.99-0.5317-12*0.035232)/7.99)*100","DERIVED","internal_recompute","R9 baseline: Starter Monthly $7.99/mo / 12 outputs at HD-premium worst-mix"),
    ("pricing_breakeven","stage1_baseline","stage1_standard_50_monthly_baseline_hd_premium_margin_pct","83.35","pct","=((14.99-0.7347-50*0.035232)/14.99)*100","DERIVED","internal_recompute","R9 baseline: Standard Monthly $14.99/mo / 50 outputs at HD-premium worst-mix"),
    # stress (refund + support + chargeback only) — kept for crosscheck parity with historical stress rows
    ("pricing_breakeven","stage1_stress","stage1_small_3_pack_stress_hd_premium_margin_pct","83.97","pct","=((4.99-0.4447-3*0.035232-0.2246)/4.99)*100","DERIVED","internal_recompute","R9 stress: refund2+support1+chargeback0.5; HD-premium worst-mix"),
    ("pricing_breakeven","stage1_stress","stage1_family_15_pack_stress_hd_premium_margin_pct","87.57","pct","=((14.99-0.7347-15*0.035232-0.7746)/14.99)*100","DERIVED","internal_recompute","R9 stress: refund2+support1+chargeback0.5; HD-premium worst-mix"),
    ("pricing_breakeven","stage1_stress","stage1_starter_12_monthly_stress_hd_premium_margin_pct","83.62","pct","=((7.99-0.5317-12*0.035232-0.3546)/7.99)*100","DERIVED","internal_recompute","R9 stress: refund2+support1+chargeback0.5; HD-premium worst-mix"),
    ("pricing_breakeven","stage1_stress","stage1_standard_50_monthly_stress_hd_premium_margin_pct","79.35","pct","=((14.99-0.7347-50*0.035232-0.7746)/14.99)*100","DERIVED","internal_recompute","R9 stress: refund2+support1+chargeback0.5; HD-premium worst-mix"),
    # modeled_stress_case (full reserves + retry fal cost)
    ("pricing_breakeven","stage1_modeled_stress_case","stage1_small_3_pack_modeled_stress_margin_pct","83.13","pct","=((4.99-0.4447-3*0.035232-3*0.035232*0.10-0.0998-0.0499-0.0999-0.003-0.0000162-0.02495-0.003)/4.99)*100","DERIVED","internal_recompute","R9 modeled_stress_case: Small Pack $4.99 / 3 outputs at HD-premium worst-mix; full reserves + retry_cost (>=70% floor; +13.13pp)"),
    ("pricing_breakeven","stage1_modeled_stress_case","stage1_family_15_pack_modeled_stress_margin_pct","86.60","pct","=((14.99-0.7347-15*0.035232-15*0.035232*0.10-0.2998-0.1499-0.1499-0.015-0.000081-0.07495-0.003)/14.99)*100","DERIVED","internal_recompute","R9 modeled_stress_case: Family Pack $14.99 / 15 outputs at HD-premium worst-mix; full reserves + retry_cost (>=70% floor; +16.60pp)"),
    ("pricing_breakeven","stage1_modeled_stress_case","stage1_starter_12_monthly_modeled_stress_margin_pct","82.40","pct","=((7.99-0.5317-12*0.035232-12*0.035232*0.10-0.1598-0.0799-0.1149-0.012-0.0000648-0.03995-0.003)/7.99)*100","DERIVED","internal_recompute","R9 modeled_stress_case: Starter Monthly $7.99/mo / 12 outputs at HD-premium worst-mix; full reserves + retry_cost (>=70% floor; +12.40pp)"),
    ("pricing_breakeven","stage1_modeled_stress_case","stage1_standard_50_monthly_modeled_stress_margin_pct","77.32","pct","=((14.99-0.7347-50*0.035232-50*0.035232*0.10-0.2998-0.1499-0.1499-0.050-0.00027-0.07495-0.003)/14.99)*100","DERIVED","internal_recompute","R9 modeled_stress_case: Standard Monthly $14.99/mo / 50 outputs at HD-premium worst-mix; full reserves + retry_cost (>=70% floor; +7.32pp)"),
    # ---------- R9 MUTATION GUARD SENTINEL ROWS (read by crosscheck.py) ----------
    # The mutation guard flips pack_small_count_credits between 15 (correct) and 3 (broken t_2b085e44).
    # When 15: 15 / 5 (SD debit) = 3 SD jobs ≥ advertised 3 → PASS.
    # When 3:  3 / 5 = 0 SD jobs < advertised 3 → FAIL (crosscheck.py exits 1).
    ("pricing_tier","stage1_mutation_guard","r9_pack_small_credits_expected","15","credits","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.2","R9 credit-unit rule canonical value; mutation guard compares actual pack_small_credits_granted against this"),
    ("pricing_tier","stage1_mutation_guard","r9_pack_small_advertised_max_SD","3","restorations","fixed","DERIVED","stage-1-pricing-and-entitlement-contract.md §1.1","Up to 3 restorations display promise; mutation guard requires floor(credits/SD_debit) >= advertised"),
    ("pricing_tier","stage1_mutation_guard","r9_credit_debit_sd","5","credits","fixed","DERIVED","monthly_tier/credit_debit_sd","SD debit = 5 credits per successful generation"),
]

# Sanity check: every row has exactly 9 columns
bad = []
for i, r in enumerate(ROWS, start=2):
    if len(r) != 9:
        bad.append((i, r))
if bad:
    print("BAD ROWS:")
    for i, r in bad:
        print(i, len(r), r)
    raise SystemExit(1)

with open("/home/projects/face-photo-restorer/docs/pricing/cost-model.csv", "w", newline="") as f:
    w = csv.writer(f, quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    w.writerow(HEADER)
    for r in ROWS:
        w.writerow(r)
print(f"wrote {len(ROWS)} rows")