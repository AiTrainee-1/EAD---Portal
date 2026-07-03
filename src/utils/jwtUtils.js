// ════════════════════════════════════════
// EDP HelpDesk – JWT Utilities
// Uses SubtleCrypto when available (HTTPS / localhost).
// Falls back to a JS hash signer on insecure origins (plain HTTP on LAN),
// where crypto.subtle is undefined — without this fallback, every page
// refresh would throw during token verification and log the admin out.
// ════════════════════════════════════════

const SECRET = import.meta.env.VITE_JWT_SECRET || 'edp-helpdesk-default-secret-2024';
const STORAGE_KEY = 'edp_hd_token';
const TOKEN_TTL   = 30 * 24 * 60 * 60 * 1000; // 30 days

// ── Encode / Decode ──
function b64Encode(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64Decode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return decodeURIComponent(escape(atob(str)));
}

const subtleAvailable = typeof crypto !== 'undefined' && !!crypto.subtle;

// ── Fallback signer (FNV-1a based, keyed with the secret) ──
function fallbackSign(data) {
  const input = `${SECRET}::${data}::${SECRET}`;
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
    h2 ^= h2 >>> 13;
  }
  return `fb.${h1.toString(16)}${h2.toString(16)}`;
}

async function getKey() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function subtleSign(data) {
  const key = await getKey();
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return b64Encode(String.fromCharCode(...new Uint8Array(sig)));
}

async function signData(data) {
  if (subtleAvailable) {
    try { return await subtleSign(data); } catch { /* fall through */ }
  }
  return fallbackSign(data);
}

// ── Create Token ──
export async function createToken(username) {
  const header  = b64Encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64Encode(JSON.stringify({
    sub: username,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL
  }));
  const data = `${header}.${payload}`;
  const signature = await signData(data);
  const token = `${data}.${signature}`;
  localStorage.setItem(STORAGE_KEY, token);
  return token;
}

// ── Verify Token ──
// Accepts a signature produced by either signer, so a session created on
// localhost (SubtleCrypto) still verifies after the app moves origins.
export async function verifyToken(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payloadB64, sigB64] = parts;
    const data = `${header}.${payloadB64}`;

    let valid = false;
    if (sigB64 === fallbackSign(data)) valid = true;
    if (!valid && subtleAvailable) {
      try { valid = (await subtleSign(data)) === sigB64; } catch { /* ignore */ }
    }
    if (!valid) return null;

    const payload = JSON.parse(b64Decode(payloadB64));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

// ── Storage Helpers ──
export function getStoredToken() {
  return localStorage.getItem(STORAGE_KEY);
}

export function clearToken() {
  localStorage.removeItem(STORAGE_KEY);
}
