export const ADMIN_PIN = 'nf-admin-pin';
export const validPin = (pin: string) => /^\d{4}$/.test(pin);

/**
 * Evita che il PIN si legga a colpo d'occhio nei dati salvati.
 * Non è una protezione vera: senza un server non può esserlo.
 */
export function hashPin(owner: string, pin: string) {
  let hash = 2166136261;
  for (const c of `${owner}:${pin}`) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
  return hash.toString(16);
}
