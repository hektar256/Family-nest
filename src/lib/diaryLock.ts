// Client-side diary lock using a real SHA-256 hashed 4-digit PIN
// plus optional WebAuthn platform biometrics (Fingerprint / Face ID).

const PIN_PREFIX = 'family_nest_diary_pin_v1_';
const PASSKEY_PREFIX = 'family_nest_diary_passkey_v1_';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const out = new Uint8Array(buffer);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(out);
  } else {
    for (let i = 0; i < length; i += 1) {
      out[i] = Math.floor(Math.random() * 256);
    }
  }
  return out;
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return toHex(new Uint8Array(digest));
  }
  // Simple fallback hash for environments without Web Crypto subtle
  let hash = 2166136261;
  for (let i = 0; i < encoded.length; i += 1) {
    hash ^= encoded[i];
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

interface StoredPin {
  salt: string;
  hash: string;
}

export function hasDiaryPin(userId: string): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_PREFIX + userId));
  } catch {
    return false;
  }
}

export async function saveDiaryPin(userId: string, pin: string): Promise<void> {
  const salt = toHex(randomBytes(16));
  const hash = await sha256Hex(`${salt}:${pin}:${userId}`);
  const payload: StoredPin = { salt, hash };
  localStorage.setItem(PIN_PREFIX + userId, JSON.stringify(payload));
}

export async function verifyDiaryPin(userId: string, pin: string): Promise<boolean> {
  try {
    const raw = localStorage.getItem(PIN_PREFIX + userId);
    if (!raw) return false;
    const stored = JSON.parse(raw) as StoredPin;
    if (!stored.salt || !stored.hash) return false;
    const candidate = await sha256Hex(`${stored.salt}:${pin}:${userId}`);
    return candidate === stored.hash;
  } catch {
    return false;
  }
}

export function clearDiaryPin(userId: string): void {
  try {
    localStorage.removeItem(PIN_PREFIX + userId);
    localStorage.removeItem(PASSKEY_PREFIX + userId);
  } catch {
    // ignore storage errors
  }
}

export async function isPlatformBiometricAvailable(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      return false;
    }
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function hasDiaryBiometric(userId: string): boolean {
  try {
    return Boolean(localStorage.getItem(PASSKEY_PREFIX + userId));
  } catch {
    return false;
  }
}

export function clearDiaryBiometric(userId: string): void {
  try {
    localStorage.removeItem(PASSKEY_PREFIX + userId);
  } catch {
    // ignore storage errors
  }
}

export async function enableDiaryBiometric(userId: string, userName: string): Promise<boolean> {
  const available = await isPlatformBiometricAvailable();
  if (!available) return false;

  try {
    const userHandle = new TextEncoder().encode(userId.slice(0, 48));
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: {
          name: 'Family Nest',
        },
        user: {
          id: userHandle,
          name: userName || 'Family Nest Member',
          displayName: userName || 'Family Nest Member',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'discouraged',
        },
        timeout: 45000,
        attestation: 'none',
      },
    });

    if (!credential || credential.type !== 'public-key') return false;
    const publicKeyCred = credential as PublicKeyCredential;
    const encodedId = bytesToBase64Url(new Uint8Array(publicKeyCred.rawId));
    localStorage.setItem(PASSKEY_PREFIX + userId, encodedId);
    return true;
  } catch {
    return false;
  }
}

export async function verifyDiaryBiometric(userId: string): Promise<boolean> {
  const available = await isPlatformBiometricAvailable();
  if (!available) return false;

  try {
    const rawId = localStorage.getItem(PASSKEY_PREFIX + userId);
    if (!rawId) return false;

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [
          {
            type: 'public-key',
            id: base64UrlToBytes(rawId),
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 45000,
      },
    });

    return Boolean(assertion);
  } catch {
    return false;
  }
}
