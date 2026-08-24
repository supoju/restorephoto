# Owner Gate — RestorePhoto staging production smoke authorization

Date: 2026-08-24
Owner: hunter
Channel: Telegram project thread 5223
Scope: temporary Cloudflare Worker staging and synthetic-data production smoke only.

## Authorized

```yaml
deploy: true
cloudflare_d1_create: true
cloudflare_r2_create: true
cloudflare_queue_create: true
cloudflare_worker_create: true
cloudflare_secrets_write: true
synthetic_test_data: true
provider_spend: true
moderation_spend: true
github_main_push_auto_deploy: true
```

Authorized actions:

- Reuse the existing server-side `FAL_KEY` and `OPENAI_MODERATION_KEY` without exposing or committing values.
- Generate cryptographically random Session, IP Hash and Private Grant secrets and write them directly to Cloudflare Worker Secrets.
- Deploy to a temporary `workers.dev` surface.
- Use only project-owned synthetic images for input/output moderation and fal restoration smoke.
- Validate upload → input moderation → Queue → fal → output moderation → private R2 → signed download.
- Calibrate provider queue latency and the current 15-second polling deadline.
- Record call counts and observed actual cost without storing image contents or credentials.
- Configure GitHub Actions so `main` pushes run validation/build and deploy Cloudflare only after gates pass.

## Explicitly not authorized

```yaml
dns: false
namecheap_change: false
payment_live: false
stripe_live: false
public_indexing: false
analytics: false
real_user_data: false
external_posting: false
```

The temporary surface must remain `noindex`; production provider/moderation gates may be enabled only for the bounded synthetic smoke and must be documented. Payment remains disabled and no live Stripe secret may be configured.

## Resources created under this authorization

- D1: `restorephoto-staging-db`
- Queue: `restorephoto-staging-jobs`
- R2: `restorephoto-staging-input`
- R2: `restorephoto-staging-output`

Cloudflare R2 account subscription was explicitly activated by Owner in the Cloudflare UI before Bucket creation.
