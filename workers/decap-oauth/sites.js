// Which sites this Worker serves. Set SITES (JSON) in wrangler.toml:
//   { "https://example.com": { "repo": "owner/repo", "timezone": "America/New_York" } }
// ALLOWED_ORIGINS / GITHUB_REPO / SITE_TIMEZONE still work for a single site.

export function parseSites(env) {
  let sites = {};
  try { sites = JSON.parse(env.SITES || '{}') || {}; } catch { sites = {}; }
  for (const origin of String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    if (!sites[origin]) sites[origin] = { repo: env.GITHUB_REPO };
  }
  return sites;
}

export function allowedOrigins(env) {
  return Object.keys(parseSites(env));
}

// Settings for the site that made the request, or null if the origin is not allowed.
export function siteFor(env, origin) {
  const site = parseSites(env)[origin];
  if (!site) return null;
  return { repo: site.repo || env.GITHUB_REPO, timezone: site.timezone || env.SITE_TIMEZONE };
}
