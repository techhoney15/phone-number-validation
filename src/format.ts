import { parsePhoneNumber } from "./resolve";
import type { PhoneData, PhoneFormat, PhoneInput } from "./types";

/** Splits a 10-digit NANP (+1) number into area code, exchange and line. */
function nanpParts(data: PhoneData): [string, string, string] | null {
  const n = data.nationalNumber;
  if (data.countryCallingCode !== "1" || n.length !== 10) return null;
  return [n.slice(0, 3), n.slice(3, 6), n.slice(6)];
}

/** Formats already-parsed phone data. Returns `null` for an unknown format. */
export function formatPhoneData(data: PhoneData, format: PhoneFormat): string | null {
  const cc = data.countryCallingCode;
  const national = data.nationalNumber;
  const nanp = nanpParts(data);
  switch (format) {
    case "E164":
      return data.e164;
    case "INTERNATIONAL":
      return nanp ? `+${cc} ${nanp.join("-")}` : `+${cc} ${national}`;
    case "NATIONAL":
      return nanp ? `(${nanp[0]}) ${nanp[1]}-${nanp[2]}` : national;
    case "RFC3966":
      return nanp ? `tel:+${cc}-${nanp.join("-")}` : `tel:+${cc}-${national}`;
    default:
      return null;
  }
}

/**
 * Validates and formats a phone number. Returns `null` when the number is invalid.
 *
 * - `E164`: `+919876543210`
 * - `INTERNATIONAL`: `+91 9876543210` (`+1 416-555-0123` for NANP)
 * - `NATIONAL`: `9876543210` (`(416) 555-0123` for NANP)
 * - `RFC3966`: `tel:+91-9876543210` (`tel:+1-416-555-0123` for NANP)
 *
 * @param input   Phone string/number or a full `{ callingCode, countryCode, phone }` object.
 * @param format  Output format (default `"E164"`).
 * @param country Optional ISO code (`"IN"`, `"IND"`) or calling code (`"+91"`).
 */
export function formatPhoneNumber(
  input: PhoneInput,
  format: PhoneFormat = "E164",
  country?: string | number,
): string | null {
  const data = parsePhoneNumber(input, country);
  return data ? formatPhoneData(data, format) : null;
}
