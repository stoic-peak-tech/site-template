# Setting up a new computer

How to get a Mac (or any machine) ready to work on this template and deploy its Cloudflare Worker. No secret values belong in this file, in the repo, or in chat.

## 1. Tools

- **git:** run `git --version`. On a Mac, `xcode-select --install` installs it.
- **Node 22.23.4 or newer** (the repo's `engines` requirement): run `node -v`.
  - Homebrew: `brew install node@22` (then `brew link --overwrite node@22` if `node` is not found).
  - Or nvm: `nvm install 22`.

## 2. Get the code

```sh
git clone https://github.com/stoic-peak-tech/site-template
cd site-template
npm install          # only needed to work on the site itself
```

Cloning a public repo needs no GitHub login. Pull updates later with `git pull`.

## 3. Deploy the Worker (login proxy and guest submissions)

```sh
cd workers/decap-oauth
npx wrangler login               # opens a browser; sign in to the Cloudflare account and click Allow
npx wrangler secret list         # shows which secrets are already stored
npx wrangler deploy
```

Secrets live in Cloudflare, not on your computer, so a new machine does not need them re-entered. A deploy never changes stored secrets. The Worker URL is `https://decap-oauth.stoicpeak.workers.dev`.

The Worker needs four secrets:

| Secret | What it is | Where it comes from |
|---|---|---|
| `GITHUB_CLIENT_ID` | OAuth App Client ID (20 characters, starts `Ov23`) | GitHub org Settings > Developer settings > OAuth Apps > "Stoic Peak Tech CMS Login" |
| `GITHUB_CLIENT_SECRET` | OAuth App client secret (40 hex characters) | Same page. Generate a new one if lost; GitHub shows it once |
| `TURNSTILE_SECRET` | Turnstile widget secret key | Cloudflare dashboard > Turnstile > the widget |
| `GITHUB_REPO_TOKEN` | Fine-grained token, `site-template` only, Contents and Pull requests read/write, 1-year expiry | GitHub profile > Settings > Developer settings > Fine-grained tokens |

Set or replace one with `npx wrangler secret put NAME` and paste at the hidden prompt. Do not mix up the Client ID and the Client secret: pasting the secret as the ID makes the admin login popup show a GitHub 404.

Non-secret settings (`ALLOWED_ORIGINS`, `GITHUB_REPO`) are in `workers/decap-oauth/wrangler.toml`.

## 4. Work on the site locally

```sh
npm run dev          # http://localhost:4321
npx decap-server     # in a second terminal: edit at /admin with no login
npm run check        # type check
npm run build        # output in dist/
```

## 5. Commit and push

Set your identity so commits are attributed to your GitHub account (not another name or email):

```sh
git config --global user.name "StoicPeak"
git config --global user.email "340322731+StoicPeak@users.noreply.github.com"
```

Pushing needs a GitHub login: `brew install gh`, then `gh auth login`. Pushing to `main` redeploys the site through GitHub Actions.

## Things to remember

- **Token expiry:** the `GITHUB_REPO_TOKEN` expires after a year. Create a new one and run `npx wrangler secret put GITHUB_REPO_TOKEN`.
- **Guest form:** it stays hidden until `features.submissions` is `true` in `src/site.config.ts` and the Worker has all four secrets.
- **Custom domain on GitHub Pages:** the first Actions deploy clears it. Re-enter it in repo Settings > Pages and tick Enforce HTTPS.
- **Caching:** GitHub Pages caches for about 10 minutes. Hard refresh or add `?cb=1` to see changes.
- **Cloudflare free plan:** 100,000 Worker requests a day. Going over returns errors, not charges.
