// GitHub OAuth proxy for Decap CMS, for Cloudflare Workers.
// Routes: /auth (start login), /callback (finish login), /submit (guest post form).
// Settings (Worker variables/secrets):
//   GITHUB_CLIENT_ID      GitHub OAuth App client ID
//   GITHUB_CLIENT_SECRET  GitHub OAuth App client secret (secret)
//   ALLOWED_ORIGINS       Comma-separated site origins allowed to receive the token,
//                         e.g. "https://demo.stoicpeaktech.com"
//   GITHUB_SCOPE          Optional. Defaults to "public_repo,user".

import { handleSubmit } from './submit.js';

const GITHUB = 'https://github.com';

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function randomState() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

function page(message, status = 200) {
  return new Response(message, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// Returns a small page that hands the result to the Decap window that opened this popup.
function resultPage(status, payload, origins) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const html = `<!doctype html><meta charset="utf-8"><title>Signing in</title>
<script>
(function () {
  var allowed = ${JSON.stringify(origins)};
  var message = ${JSON.stringify(message)};
  function receive(e) {
    if (allowed.indexOf(e.origin) === -1) return;
    window.opener.postMessage(message, e.origin);
    window.removeEventListener('message', receive, false);
    window.close();
  }
  window.addEventListener('message', receive, false);
  window.opener.postMessage('authorizing:github', '*');
})();
</script><p>Signing in&hellip;</p>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Set-Cookie': 'oauth_state=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Lax',
    },
  });
}

async function handleAuth(request, env) {
  if (!env.GITHUB_CLIENT_ID) return page('Missing GITHUB_CLIENT_ID', 500);
  const url = new URL(request.url);
  const state = randomState();
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    scope: env.GITHUB_SCOPE || 'public_repo,user',
    state,
    redirect_uri: `${url.origin}/callback`,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${GITHUB}/login/oauth/authorize?${params}`,
      'Set-Cookie': `oauth_state=${state}; Max-Age=600; Path=/; Secure; HttpOnly; SameSite=Lax`,
    },
  });
}

async function handleCallback(request, env) {
  const origins = allowedOrigins(env);
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = getCookie(request, 'oauth_state');

  if (!code || !state || !saved || state !== saved) {
    return resultPage('error', { error: 'Login could not be verified. Please try again.' }, origins);
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return resultPage('error', { error: 'Server is not configured.' }, origins);
  }

  const res = await fetch(`${GITHUB}/login/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.access_token) {
    return resultPage('error', { error: 'GitHub did not return a token.' }, origins);
  }
  return resultPage('success', { token: data.access_token, provider: 'github' }, origins);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/submit') return handleSubmit(request, env);
    if (request.method !== 'GET') return page('Method not allowed', 405);
    if (pathname === '/auth') return handleAuth(request, env);
    if (pathname === '/callback') return handleCallback(request, env);
    return page('Decap OAuth proxy', 200);
  },
};
