# Decap OAuth proxy (Cloudflare Worker)

Lets editors log in to `/admin` with GitHub. One Worker can serve several sites: list each site in the `SITES` variable in `wrangler.toml` (origin, GitHub repo and time zone). The fine-grained `GITHUB_REPO_TOKEN` must have access to every listed repo.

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

## Guest post submissions (`/submit`)

Creates an unpublished pending post (a pull request) that shows up in Decap's Workflow tab.

1. Create a Cloudflare Turnstile widget (Managed mode) for the site's hostname. The site key goes in `src/site.config.ts`.
2. Create a fine-grained GitHub token for this repo only, with Contents and Pull requests set to read and write.
3. Edit `SITES` under `[vars]` in `wrangler.toml`, then:
   ```sh
   npx wrangler secret put GITHUB_REPO_TOKEN
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler deploy
   ```
4. Set `features.submissions: true` in `src/site.config.ts`.
