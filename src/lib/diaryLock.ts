// Native biometric authentication for Family Nest's Private Diary.
// Uses Android BiometricPrompt / iOS LocalAuthentication through Capacitor.
// WebAuthn is intentionally not used: it is unavailable in older Android WebViews.

import { Capacitor } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

const PIN_PREFIX = 'family_nest_diary_pin_v1_';
const BIOMETRIC_PREFIX = 'family_nest_diary_native_biometric_v1_';
const BIOMETRIC_MARKER = 'enabled';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(out);
  } else {
    for (let i = 0; i < length; i += 1) out[i] = Math.floor(Math.random() * 256);
  }
  return out;
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return toHex(new Uint8Array(digest));
  }
  // Compatibility fallback for WebViews without SubtleCrypto.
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
    localStorage.removeItem(BIOMETRIC_PREFIX + userId);
  } catch {
    // Ignore storage errors.
  }
}

export async function isPlatformBiometricAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const result = await BiometricAuth.checkBiometry();
    return result.isAvailable;
  } catch {
    return false;
  }
}

export function hasDiaryBiometric(userId: string): boolean {
  try {
    return localStorage.getItem(BIOMETRIC_PREFIX + userId) === BIOMETRIC_MARKER;
  } catch {
    return false;
  }
}

export function clearDiaryBiometric(userId: string): void {
  try {
    localStorage.removeItem(BIOMETRIC_PREFIX + userId);
  } catch {
    // Ignore storage errors.
  }
}

export async function enableDiaryBiometric(userId: string, _userName: string): Promise<boolean> {
  if (!(await isPlatformBiometricAvailable())) return false;
  try {
    await BiometricAuth.authenticate({
      reason: 'Confirm your identity to enable Private Diary fingerprint unlock.',
      cancelTitle: 'Cancel',
      allowDeviceCredential: false,
      androidTitle: 'Enable Private Diary Unlock',
      androidSubtitle: 'Confirm your identity',
      androidConfirmationRequired: false,
    });
    localStorage.setItem(BIOMETRIC_PREFIX + userId, BIOMETRIC_MARKER);
    return true;
  } catch {
    return false;
  }
}

export async function verifyDiaryBiometric(userId: string): Promise<boolean> {
  if (!hasDiaryBiometric(userId) || !(await isPlatformBiometricAvailable())) return false;
  try {
    await BiometricAuth.authenticate({
      reason: 'Unlock your Private Diary.',
      cancelTitle: 'Use PIN instead',
      allowDeviceCredential: false,
      androidTitle: 'Unlock Private Diary',
      androidSubtitle: 'Confirm your identity to view your notes',
      androidConfirmationRequired: false,
    });
    return true;
  } catch {
    return false;
  }
}
