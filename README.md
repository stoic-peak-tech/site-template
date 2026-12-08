# Stoic Peak Tech site template

An Astro + TypeScript starter for small-business sites, with an FAQ and a blog built on content collections. The live demo ("Fieldstone Studio", a fictional craft studio) is at https://demo.stoicpeaktech.com.

## Quick start

```sh
npm install
npm run dev      # local preview
npm run check    # type check
npm run build    # output in dist/
```

Requires Node 22.23.4 or newer.

## Make it a client site

1. **Identity:** edit `src/site.config.ts` (name, tagline, description, production `url`, email).
2. **Look:** edit the variables in `src/styles/theme.css` (colors, fonts, radius, widths). Fonts are self-hosted npm packages imported in `src/layouts/Layout.astro`; to change them, install new `@fontsource` packages and update the imports and the two font variables. The home page copy and the three craft drawings (`src/components/CraftArt.astro`) belong to the fictional demo studio, so replace them for a real client.
3. **Go live:** set `demo: false` in `src/site.config.ts`. That removes the demo banner and the `noindex` tag, and makes `robots.txt` allow crawling and list the sitemap.
4. **Domain:** replace `public/CNAME` with the client's domain.
5. **Content:** replace the sample files in `src/content/faq` and `src/content/blog`, and rewrite `src/pages/index.astro`.

## Feature toggles

`features.faq` and `features.blog` in `src/site.config.ts` hide each feature from the navigation, home page and sitemap. To remove one fully, also delete its folder in `src/pages` and `src/content`.

## Writing content

**FAQ:** one Markdown file per question in `src/content/faq`. Front matter: `question`, `order`, optional `category`. The body is the answer. The FAQ page includes `FAQPage` structured data.

**Blog:** one Markdown file per post in `src/content/blog`. Front matter: `title`, `description`, `date`, optional `author`, `guest`, `tags`, `updated` (and `draft`, for hand-edited files).

- `guest: true` shows a "Guest post" label.
- Posts that are saved but not yet published in the editor (the editorial workflow's draft and review stages) are not on the site. Publishing a post makes it live. There is no separate "hidden" switch in the editor.
- `draft: true` still works if you edit a file by hand: the post is kept out of the site, sitemap and search results.

Blog posts include `BlogPosting` structured data.

## Deploying (GitHub Pages)

The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`.

1. Settings → Pages → Source: **GitHub Actions**.
2. After the first deploy, re-enter the custom domain in Settings → Pages and tick Enforce HTTPS (the Actions deploy clears it once).
3. Point a `CNAME` DNS record for the (sub)domain at `stoic-peak-tech.github.io`.

## Roadmap

Phase 2 adds a submit-and-approve flow so guests can submit posts for review and the owner can approve them and edit the FAQ without touching code.

## Editing content in the browser (Decap CMS)

`/admin` is a browser editor for the FAQ and blog (config in `public/admin/config.yml`). Saving creates a pull request; publishing merges it and the site redeploys.

- **Local use, no login:** run `npx decap-server` in one terminal and `npm run dev` in another, then open `/admin`.
- **On the live site:** GitHub login needs a small OAuth proxy (a GitHub OAuth App plus a serverless handler). Set its URL as `base_url` in `config.yml`. Editors need a GitHub account with write access to the repo.
- For a new client, change `repo` in `config.yml` and update the fields if you change the content schema.
