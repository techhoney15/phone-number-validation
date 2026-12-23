import type { CountryPhoneData } from "./data/countryData";

export type { CountryPhoneData };

/** Input accepted by {@link validatePhoneNumber}. Every field is optional. */
export interface PhoneNumberInput {
  /** International calling code, with or without `+` / `00`, e.g. `"+91"`, `"91"`, `91`. */
  callingCode?: string | number;
  /** ISO 3166-1 alpha-2 or alpha-3 country code (case-insensitive), e.g. `"IN"`, `"in"`, `"IND"`. */
  countryCode?: string;
  /** The phone number in national (`"098765 43210"`) or international (`"+91 98765 43210"`) form. */
  phone?: string | number;
}

/** Anything the convenience helpers accept as a phone number. */
export type PhoneInput = string | number | PhoneNumberInput;

/** Output formats supported by {@link formatPhoneNumber}. */
export type PhoneFormat = "E164" | "INTERNATIONAL" | "NATIONAL" | "RFC3966";

/** Country metadata returned by the lookup helpers. */
export interface CountryInfo extends CountryPhoneData {
  /** Calling code prefixed with `+`, e.g. `"+91"`. */
  countryCallingCodeWithPlus: string;
  /** Flag emoji derived from the ISO alpha-2 code, e.g. `"🇮🇳"`. */
  flag: string;
}

/** Parsed details of a valid phone number. */
export interface PhoneData {
  countryCode: string;
  countryCode3: string;
  countryCallingCode: string;
  countryCallingCodeWithPlus: string;
  countryName: string;
  flag: string;
  /** National significant number (digits only, no trunk `0`, no calling code). */
  phone: string;
  /** Same as `phone`. */
  nationalNumber: string;
  /** E.164 representation, e.g. `"+919876543210"`. */
  e164: string;
  /** e.g. `"91 9876543210"`. */
  formalPhoneNumber: string;
  /** e.g. `"+91 9876543210"`. */
  formalPhoneNumberWithPlus: string;
  /** @deprecated Misspelled v1 field kept for backwards compatibility. Use `formalPhoneNumberWithPlus`. */
  formalPhoneNumerWithPlus: string;
  /** e.g. `"+91 9876543210"`. */
  standardizedPhoneNumber: string;
}

/** Machine-readable error codes (stable across releases; use these instead of matching `error` text). */
export type PhoneErrorCode =
  | "PHONE_REQUIRED"
  | "INVALID_PHONE"
  | "INVALID_LENGTH"
  | "INVALID_PREFIX"
  | "INVALID_CALLING_CODE"
  | "INVALID_COUNTRY_CODE"
  | "COUNTRY_NOT_FOUND"
  | "CODE_MISMATCH"
  | "COUNTRY_NOT_DETECTED";

export interface PhoneValidationSuccess {
  status: true;
  error: null;
  errorCode: null;
  message: string;
  data: PhoneData;
}

export interface PhoneValidationFailure {
  status: false;
  error: string;
  errorCode: PhoneErrorCode;
  data: null;
}

/** Result of {@link validatePhoneNumber}. Narrow on `status`. */
export type PhoneValidationResult = PhoneValidationSuccess | PhoneValidationFailure;

/** Result of {@link getCountryData}. Narrow on `status`. */
export type CountryDataResult =
  { status: true; error: null; data: CountryInfo } | { status: false; error: string; data: null };
