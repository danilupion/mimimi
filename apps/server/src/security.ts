import type { FastifyReply } from 'fastify';

/** Pages: scripts, styles, sounds and connections from this origin only; the reaction GIFs from gifcept. */
export const PAGE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: https://gifcept.com",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

const COMMON: Readonly<Record<string, string>> = {
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  // Browsers ignore it over plain http (local runs); behind the HTTPS proxy it pins https.
  'strict-transport-security': 'max-age=31536000',
};

export const commonHeaders = (reply: FastifyReply): FastifyReply => reply.headers(COMMON);

/** Creations are unlisted: whoever has the link, and no search engine. */
export const unlisted = (reply: FastifyReply): FastifyReply =>
  reply.header('x-robots-tag', 'noindex, nofollow');
