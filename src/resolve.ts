import type { CountryPhoneData } from "./data/countryData";
import {
  findCountriesByCallingCode,
  findCountry,
  getFlagEmoji,
  resolutionOrder,
} from "./countries";
import { normalizeCallingCode, normalizeCountryCode, parseRawPhone, toText } from "./normalize";
import type {
  PhoneData,
  PhoneErrorCode,
  PhoneInput,
  PhoneNumberInput,
  PhoneValidationFailure,
  PhoneValidationResult,
  PhoneValidationSuccess,
} from "./types";

/** E.164 allows at most 15 digits including the calling code. */
const MAX_E164_DIGITS = 15;
const MIN_NATIONAL_DIGITS = 4;
/** Prefix lists longer than this are summarized instead of listed in error messages. */
const MAX_LISTED_PREFIXES = 10;

function fail(errorCode: PhoneErrorCode, error: string): PhoneValidationFailure {
  return { status: false, error, errorCode, data: null };
}

function label(country: CountryPhoneData): string {
  return `${country.countryName} (${country.countryCode})`;
}

function isLengthValid(country: CountryPhoneData, national: string): boolean {
  const lengths = country.phone_number_lengths;
  if (lengths.length) return lengths.includes(national.length);
  return (
    national.length >= MIN_NATIONAL_DIGITS &&
    national.length + country.countryCallingCode.length <= MAX_E164_DIGITS
  );
}

function isPrefixValid(country: CountryPhoneData, national: string): boolean {
  const prefixes = country.mobile_begin_with;
  return !prefixes.length || prefixes.some((prefix) => national.startsWith(prefix));
}

function success(country: CountryPhoneData, national: string): PhoneValidationSuccess {
  const cc = country.countryCallingCode;
  const data: PhoneData = {
    countryCode: country.countryCode,
    countryCode3: country.countryCode3,
    countryCallingCode: cc,
    countryCallingCodeWithPlus: `+${cc}`,
    countryName: country.countryName,
    flag: getFlagEmoji(country.countryCode),
    phone: national,
    nationalNumber: national,
    e164: `+${cc}${national}`,
    formalPhoneNumber: `${cc} ${national}`,
    formalPhoneNumberWithPlus: `+${cc} ${national}`,
    formalPhoneNumerWithPlus: `+${cc} ${national}`,
    standardizedPhoneNumber: `+${cc} ${national}`,
  };
  return {
    status: true,
    error: null,
    errorCode: null,
    message: `Phone number is valid for ${label(country)}`,
    data,
  };
}

/**
 * Possible national numbers for `digits`: as written, without a trunk `0`, and (for national input
 * only) without a leading calling code typed without `+`.
 */
function nationalCandidates(country: CountryPhoneData, digits: string, international: boolean) {
  const candidates = [digits];
  if (digits.startsWith("0")) candidates.push(digits.slice(1));
  const cc = country.countryCallingCode;
  if (!international && digits.length > cc.length && digits.startsWith(cc)) {
    candidates.push(digits.slice(cc.length));
  }
  return candidates;
}

function matchCountry(
  country: CountryPhoneData,
  digits: string,
  international: boolean,
): PhoneValidationResult {
  const candidates = nationalCandidates(country, digits, international);
  for (const national of candidates) {
    if (isLengthValid(country, national) && isPrefixValid(country, national)) {
      return success(country, national);
    }
  }

  if (candidates.some((national) => isLengthValid(country, national))) {
    const prefixes = country.mobile_begin_with;
    return fail(
      "INVALID_PREFIX",
      prefixes.length <= MAX_LISTED_PREFIXES
        ? `Phone number for ${label(country)} must start with one of: ${prefixes.join(", ")}`
        : `Phone number does not start with a valid prefix for ${label(country)}`,
    );
  }

  const lengths = country.phone_number_lengths;
  return fail(
    "INVALID_LENGTH",
    lengths.length
      ? `Invalid phone number length for ${label(country)}, it should be ${lengths.join(" or ")} digits`
      : `Invalid phone number length for ${label(country)}`,
  );
}

function detectCountry(digits: string): PhoneValidationResult {
  if (digits.length < MIN_NATIONAL_DIGITS + 1 || digits.length > MAX_E164_DIGITS) {
    return fail("INVALID_LENGTH", "Invalid phone number length");
  }
  for (let size = 1; size <= 3; size++) {
    const rest = digits.slice(size);
    for (const country of resolutionOrder(digits.slice(0, size))) {
      const result = matchCountry(country, rest, true);
      if (result.status) return result;
    }
  }
  return fail(
    "COUNTRY_NOT_DETECTED",
    "Could not determine country from phone number, please provide calling code or country code",
  );
}

function toPhoneNumberInput(input: unknown): PhoneNumberInput {
  if (typeof input === "object" && input !== null) return input as PhoneNumberInput;
  return { phone: input as string | number | undefined };
}

/**
 * Validates a phone number and returns its parsed details.
 *
 * - `countryCode` (ISO alpha-2/alpha-3, any case) takes precedence when a calling code is shared.
 * - With only `callingCode`, every country using it is tried (e.g. `+1` resolves Canada vs US).
 * - With only `phone`, the country is detected from an international number (`+`, `00` or digits).
 * - Separators (space - . / ( )), a trunk `0` and a repeated calling code are handled automatically.
 *
 * Never throws; check `result.status`.
 */
export function validatePhoneNumber(
  input: PhoneNumberInput | string | number = {},
): PhoneValidationResult {
  const { callingCode, countryCode, phone } = toPhoneNumberInput(input);

  const rawPhone = toText(phone);
  if (!rawPhone) return fail("PHONE_REQUIRED", "Phone number is required");

  let calling: string | null = null;
  if (toText(callingCode)) {
    calling = normalizeCallingCode(callingCode);
    if (!calling) return fail("INVALID_CALLING_CODE", "Invalid calling code");
  }

  let iso: string | null = null;
  if (toText(countryCode)) {
    iso = normalizeCountryCode(countryCode);
    if (!iso) return fail("INVALID_COUNTRY_CODE", "Invalid country code");
  }

  const parsed = parseRawPhone(rawPhone);
  if (!parsed) return fail("INVALID_PHONE", "Invalid phone number");

  let candidates: CountryPhoneData[];
  if (iso) {
    const country = findCountry(iso);
    if (!country) {
      return fail("COUNTRY_NOT_FOUND", "Country data not found for the provided codes");
    }
    if (calling && calling !== country.countryCallingCode) {
      return fail(
        "CODE_MISMATCH",
        "The provided calling code and country code do not match the same country",
      );
    }
    candidates = [country];
  } else if (calling) {
    candidates = resolutionOrder(calling);
    if (!candidates.length) {
      return fail("COUNTRY_NOT_FOUND", "Country data not found for the provided codes");
    }
  } else {
    return detectCountry(parsed.digits);
  }

  const code = (candidates[0] as CountryPhoneData).countryCallingCode;
  let digits = parsed.digits;
  let international = parsed.international;
  if (international) {
    if (digits.startsWith(code)) {
      digits = digits.slice(code.length);
    } else if (parsed.writtenDigits !== digits) {
      // A leading "00" not followed by this country's calling code is treated as a national number.
      digits = parsed.writtenDigits;
      international = false;
    } else {
      return fail(
        "CODE_MISMATCH",
        `The phone number's calling code does not match the provided country (+${code})`,
      );
    }
  }

  for (const country of candidates) {
    const result = matchCountry(country, digits, international);
    if (result.status) return result;
  }
  const primary = iso ? (candidates[0] as CountryPhoneData) : findCountriesByCallingCode(code)[0];
  return matchCountry(primary as CountryPhoneData, digits, international);
}

/**
 * Builds a {@link PhoneNumberInput} from a phone and an optional country hint, which may be an ISO
 * code (`"GB"`, `"gbr"`) or a calling code (`"+44"`, `44`).
 */
export function toInput(phone: PhoneInput, country?: string | number): PhoneNumberInput {
  const input: PhoneNumberInput =
    typeof phone === "object" && phone !== null ? { ...phone } : { phone };
  const hint = toText(country);
  if (hint) {
    if (/^[a-z]{2,3}$/i.test(hint)) input.countryCode = hint;
    else input.callingCode = hint;
  }
  return input;
}

/** `true` when the number is valid (optionally for the given ISO code or calling code). */
export function isValidPhoneNumber(phone: PhoneInput, country?: string | number): boolean {
  return validatePhoneNumber(toInput(phone, country)).status;
}

/** Parsed details of a valid number, or `null` when invalid. */
export function parsePhoneNumber(phone: PhoneInput, country?: string | number): PhoneData | null {
  return validatePhoneNumber(toInput(phone, country)).data;
}
