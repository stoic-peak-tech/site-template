# Decap OAuth proxy (Cloudflare Worker)

Lets editors log in to `/admin` with GitHub. One Worker can serve several sites: list each site's origin in `ALLOWED_ORIGINS`, comma-separated.

## Setup

1. Create a Cloudflare account and note your `*.workers.dev` subdomain.
2. Create a GitHub OAuth App (org Settings → Developer settings → OAuth Apps):
   - Homepage URL: the site URL
   - Authorization callback URL: `https://decap-oauth.<your-subdomain>.workers.dev/callback`
3. From this folder:
   ```sh
   npx wrangler login
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler deploy
   ```
4. In `public/admin/config.yml`, set `base_url: https://decap-oauth.<your-subdomain>.workers.dev`.

The client secret is stored only as a Worker secret. Never commit it.
