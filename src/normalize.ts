/** Characters commonly used to format phone numbers: whitespace, - . / ( ) and unicode dashes. */
const SEPARATORS = /[\s\-./()\u2010-\u2015\u2212]/g;

export function toText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

export function stripSeparators(value: string): string {
  return value.replace(SEPARATORS, "");
}

/** Normalizes `"+91"`, `"0091"`, `"91"`, `91` → `"91"`. Returns `null` when not a plausible calling code. */
export function normalizeCallingCode(value: unknown): string | null {
  let code = stripSeparators(toText(value));
  if (code.startsWith("+")) code = code.slice(1);
  else if (code.startsWith("00")) code = code.slice(2);
  return /^\d{1,4}$/.test(code) ? code : null;
}

/** Normalizes `"in"`, `" IND "` → `"IN"` / `"IND"`. Returns `null` when not 2–3 ASCII letters. */
export function normalizeCountryCode(value: unknown): string | null {
  const code = toText(value).toUpperCase();
  return /^[A-Z]{2,3}$/.test(code) ? code : null;
}

export interface RawPhone {
  digits: string;
  /** True when the number was written with a leading `+` or `00` international prefix. */
  international: boolean;
  /** Digits exactly as written (including a leading `00`), used when `00` turns out to be national. */
  writtenDigits: string;
}

/** Strips separators, a `tel:` scheme and the `+` / `00` international prefix. Returns `null` for non-digit input. */
export function parseRawPhone(value: string): RawPhone | null {
  let text = stripSeparators(value.replace(/^tel:/i, ""));
  let international = false;
  if (text.startsWith("+")) {
    international = true;
    text = text.slice(1);
  }
  if (!/^\d+$/.test(text)) return null;
  const writtenDigits = text;
  if (!international && text.startsWith("00")) {
    international = true;
    text = text.slice(2);
  }
  return { digits: text, international, writtenDigits };
}
