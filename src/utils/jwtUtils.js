// ════════════════════════════════════════
// EDP HelpDesk – JWT Utilities
// Uses SubtleCrypto (no extra dependencies)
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

async function getKey() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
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
  const key  = await getKey();
  const sig  = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const signature = b64Encode(String.fromCharCode(...new Uint8Array(sig)));
  const token = `${data}.${signature}`;
  localStorage.setItem(STORAGE_KEY, token);
  return token;
}

// ── Verify Token ──
export async function verifyToken(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payloadB64, sigB64] = parts;
    const data    = `${header}.${payloadB64}`;
    const key     = await getKey();
    const sigBuf  = Uint8Array.from(atob(sigB64.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
    const valid   = await crypto.subtle.verify('HMAC', key, sigBuf, new TextEncoder().encode(data));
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
