// Guest post submissions: validates a form post, checks Turnstile, and opens a pull
// request that Decap CMS shows in its editorial workflow ("Workflow" tab) for review.
//
// Settings: GITHUB_REPO (owner/name), GITHUB_REPO_TOKEN (secret; fine-grained token,
// this repo only, Contents + Pull requests: read/write), TURNSTILE_SECRET (secret),
// ALLOWED_ORIGINS, optional SUBMIT_BRANCH (default "main"), optional SITE_TIMEZONE
// (IANA name, default "America/New_York") used to date posts in the site's local time.

const LIMITS = { title: 120, name: 80, summary: 200, body: 10000 };
const GH = 'https://api.github.com';

// Today's date (YYYY-MM-DD) in the given time zone, not UTC.
export function localDate(now, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
}

function clean(v, max) {
  return String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

// Guests may not add raw HTML: escape angle brackets so the page can't carry markup or scripts.
function escapeHtml(s) {
  return s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function validate(input) {
  const title = clean(input.title, LIMITS.title);
  const name = clean(input.name, LIMITS.name);
  const summary = clean(input.summary, LIMITS.summary);
  const body = clean(input.body, LIMITS.body);
  const errors = [];
  if (title.length < 3) errors.push('Please add a title.');
  if (name.length < 2) errors.push('Please add your name.');
  if (summary.length < 10) errors.push('Please add a one or two sentence summary.');
  if (body.length < 50) errors.push('Please write a little more (at least a few sentences).');
  return { ok: errors.length === 0, errors, value: { title, name, summary, body: escapeHtml(body) } };
}

export function buildFile(v, date) {
  const fm = [
    '---',
    `title: ${JSON.stringify(v.title.replace(/[<>]/g, ''))}`,
    `description: ${JSON.stringify(v.summary.replace(/[<>]/g, ''))}`,
    `date: ${date}`,
    `author: ${JSON.stringify(v.name.replace(/[<>]/g, ''))}`,
    'guest: true',
    'tags: []',
    '---',
    '',
  ].join('\n');
  return fm + v.body + '\n';
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function gh(env, path, init = {}) {
  const res = await fetch(`${GH}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.GITHUB_REPO_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'decap-oauth-worker',
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GitHub ${init.method || 'GET'} ${path} failed: ${res.status}`);
  return data;
}

async function verifyTurnstile(env, token, ip) {
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET || '', response: token || '' });
  if (ip) form.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  return data.success === true;
}

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(origin)) return null;
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}

function json(body, status, cors) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...(cors || {}) } });
}

export async function handleSubmit(request, env) {
  const origin = request.headers.get('Origin') || '';
  const cors = corsHeaders(origin, env);
  if (!cors) return json({ ok: false, error: 'Origin not allowed.' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405, cors);

  let input;
  try { input = await request.json(); } catch { return json({ ok: false, error: 'Invalid request.' }, 400, cors); }

  // Honeypot: bots fill the hidden "website" field. Pretend it worked, create nothing.
  if (input.website) return json({ ok: true }, 200, cors);

  const check = validate(input);
  if (!check.ok) return json({ ok: false, error: check.errors.join(' ') }, 400, cors);

  if (!(await verifyTurnstile(env, input.turnstileToken, request.headers.get('CF-Connecting-IP')))) {
    return json({ ok: false, error: 'Spam check failed. Please reload and try again.' }, 400, cors);
  }
  if (!env.GITHUB_REPO || !env.GITHUB_REPO_TOKEN) return json({ ok: false, error: 'Submissions are not set up yet.' }, 500, cors);

  const now = new Date();
  const date = localDate(now, env.SITE_TIMEZONE);
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(2)), (b) => b.toString(16).padStart(2, '0')).join('');
  const slug = `${date.slice(0, 4)}-${slugify(check.value.title)}-${rand}`;
  const branch = `cms/blog/${slug}`;
  const base = env.SUBMIT_BRANCH || 'main';
  const repo = env.GITHUB_REPO;

  try {
    const ref = await gh(env, `/repos/${repo}/git/ref/heads/${base}`);
    await gh(env, `/repos/${repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: ref.object.sha }) });
    await gh(env, `/repos/${repo}/contents/src/content/blog/${slug}.md`, {
      method: 'PUT',
      body: JSON.stringify({ message: `Create Blog posts “${slug}”`, content: toBase64(buildFile(check.value, date)), branch }),
    });
    const pr = await gh(env, `/repos/${repo}/pulls`, {
      method: 'POST',
      body: JSON.stringify({
        title: `Create Blog posts “${slug}”`,
        head: branch,
        base,
        body: 'Guest post submitted through the website form. Review it in the CMS Workflow tab, edit if needed, then publish.',
      }),
    });
    await gh(env, `/repos/${repo}/issues/${pr.number}/labels`, { method: 'POST', body: JSON.stringify({ labels: ['decap-cms/pending_review'] }) });
  } catch (e) {
    console.log(String(e));
    return json({ ok: false, error: 'Something went wrong saving your post. Please try again later.' }, 502, cors);
  }
  return json({ ok: true }, 200, cors);
}
