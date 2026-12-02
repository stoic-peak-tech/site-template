/**
 * Everything that changes from one client to the next lives here and in
 * src/styles/theme.css. Pages and components read from this file.
 */
export const siteConfig = {
  name: 'Fieldstone Studio',
  tagline: 'A neighborhood craft studio',
  description:
    'Fieldstone Studio is a fictional neighborhood craft studio used to demonstrate the Stoic Peak Tech website template, including its FAQ and blog.',
  // Production URL of the site. Used for canonical links, the sitemap and structured data.
  url: 'https://demo.stoicpeaktech.com',
  email: 'hello@example.com',

  // Demo mode shows a banner and tells search engines not to index the site.
  // Set to false for a real client site.
  demo: true,

  // Switch template pieces on or off. Turning one off hides it from the nav,
  // the home page and the sitemap. To remove it entirely, also delete its
  // folder under src/pages and src/content.
  features: {
    faq: true,
    blog: true,
    // Guest post form at /submit/. Needs the Worker's /submit route plus a Turnstile site key.
    submissions: false,
  },

  submissions: {
    endpoint: 'https://decap-oauth.stoicpeak.workers.dev/submit',
    turnstileSiteKey: '0x4AAAAAAGdT0buRZrQ22UHM', // public key from Cloudflare Turnstile
  },

  credit: { text: 'Website by Stoic Peak Tech', href: 'https://stoicpeaktech.com' },
} as const;

export type SiteConfig = typeof siteConfig;
