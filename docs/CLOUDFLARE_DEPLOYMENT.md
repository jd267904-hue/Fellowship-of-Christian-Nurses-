# FCN Unimaid — Cloudflare Workers deployment

The web client in `apps/web` is deployed to Cloudflare Workers using the official
`@opennextjs/cloudflare` adapter. The Flutter mobile app, Supabase project,
Cloudinary cloud, and their existing data remain separate and unchanged.

## Before the first deployment

1. Merge the Cloudflare deployment changes into `main`.
2. In Cloudflare, create an API token with permission to edit Workers Scripts
   for the FCN account. Store it as the GitHub Actions secret
   `CLOUDFLARE_API_TOKEN`. Never commit or paste the token into source code.
3. Add these repository Actions secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
4. Confirm that the Supabase URL and publishable key belong to the existing
   FCN project and that the Cloudinary cloud name is correct.

The Cloudflare account ID and Worker name are already set in
`apps/web/wrangler.jsonc`. The three `NEXT_PUBLIC_*` values are public
client configuration, not privileged secrets. Do not add Supabase service-role
keys, database passwords, or Cloudinary API secrets to these variables.

## Local commands

Run from the repository root:

- `npm install`
- `npm run cf:preview --workspace=apps/web` — build and preview in the Workers runtime.
- `npm run cf:deploy --workspace=apps/web` — build and deploy to the configured Worker.
- `npm run cf:typegen --workspace=apps/web` — generate Cloudflare binding types.

The ordinary `npm run dev` and `npm run build` Next.js workflows remain available.

## Automatic production deployment

After the changes are merged and all four GitHub Actions secrets are configured,
`.github/workflows/cloudflare-deploy.yml` builds and deploys the web app when
relevant changes reach `main`, or when manually started from the Actions tab.

The Worker is named `fcn-unimaid-web` and uses its `workers.dev` address.
A custom domain can be attached later in Cloudflare after the first successful
deployment.

## Important notes

- This config uses OpenNext because the current web app is Next.js 15.5.
  Cloudflare's current Next.js guidance recommends vinext for new apps, but
  OpenNext is the supported compatibility path for maintaining this existing
  Next.js application.
- The adapter requires a recent Next.js 15.5 patch; the web dependency is
  updated to 15.5.29 or later within the 15.5 line.
- No R2 bucket, D1 database, KV namespace, or Cloudflare Images migration is
  required for the current architecture. Supabase remains the database/auth
  provider and Cloudinary remains the media provider.
- Validate sign-in, registration, protected EXCO/admin routes, uploads,
  private-file access, CBT, and community flows on the deployed preview before
  announcing production availability.
