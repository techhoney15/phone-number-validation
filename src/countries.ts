import { countryPhoneData, type CountryPhoneData } from "./data/countryData";
import { normalizeCallingCode, normalizeCountryCode, toText } from "./normalize";
import type { CountryDataResult, CountryInfo } from "./types";

/**
 * Country chosen when a calling code is shared and nothing else disambiguates it.
 * Codes used by a single country don't need an entry.
 */
const PRIMARY_COUNTRY: Readonly<Record<string, string>> = {
  "1": "US",
  "7": "RU",
  "39": "IT",
  "44": "GB",
  "47": "NO",
  "61": "AU",
  "212": "MA",
  "262": "RE",
  "358": "FI",
  "590": "GP",
  "599": "CW",
  "672": "NF",
};

const byIso2 = new Map<string, CountryPhoneData>();
const byIso3 = new Map<string, CountryPhoneData>();
const byCallingCode = new Map<string, CountryPhoneData[]>();

for (const country of countryPhoneData) {
  byIso2.set(country.countryCode, country);
  byIso3.set(country.countryCode3, country);
  const list = byCallingCode.get(country.countryCallingCode) ?? [];
  list.push(country);
  byCallingCode.set(country.countryCallingCode, list);
}

for (const [code, list] of byCallingCode) {
  const primary = PRIMARY_COUNTRY[code];
  if (!primary) continue;
  list.sort((a, b) => Number(b.countryCode === primary) - Number(a.countryCode === primary));
}

/** Converts an ISO alpha-2 code into its flag emoji (`"IN"` → `"🇮🇳"`). Returns `""` for invalid input. */
export function getFlagEmoji(countryCode: string): string {
  const code = toText(countryCode).toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...Array.from(code, (ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

export function toCountryInfo(country: CountryPhoneData): CountryInfo {
  return {
    countryCode: country.countryCode,
    countryCode3: country.countryCode3,
    countryCallingCode: country.countryCallingCode,
    countryCallingCodeWithPlus: `+${country.countryCallingCode}`,
    countryName: country.countryName,
    flag: getFlagEmoji(country.countryCode),
    mobile_begin_with: [...country.mobile_begin_with],
    phone_number_lengths: [...country.phone_number_lengths],
  };
}

/** Looks up a country by an already-normalized ISO alpha-2 or alpha-3 code. */
export function findCountry(normalizedCode: string): CountryPhoneData | undefined {
  return normalizedCode.length === 2 ? byIso2.get(normalizedCode) : byIso3.get(normalizedCode);
}

/** Countries sharing a calling code, primary country first. */
export function findCountriesByCallingCode(normalizedCode: string): CountryPhoneData[] {
  return byCallingCode.get(normalizedCode) ?? [];
}

/**
 * Order in which countries sharing a calling code are tried when only the number can disambiguate.
 * NANP (+1) area codes are country specific, so territories (e.g. CA, PR, JM) are tried before the
 * US. For other shared codes the dataset's territory prefixes overlap the main country's ranges, so
 * the primary country (e.g. GB for +44, AU for +61) wins and territories must be requested explicitly.
 */
export function resolutionOrder(normalizedCode: string): CountryPhoneData[] {
  const list = findCountriesByCallingCode(normalizedCode);
  if (normalizedCode !== "1" || list.length < 2) return list;
  return [...list.slice(1), list[0] as CountryPhoneData];
}

/** All supported countries (242), sorted by name. */
export function getAllCountries(): CountryInfo[] {
  return countryPhoneData
    .map(toCountryInfo)
    .sort((a, b) => a.countryName.localeCompare(b.countryName, "en"));
}

/** Every country using the given calling code (`"+44"`, `"44"` or `44`), primary country first. */
export function getCountriesByCallingCode(callingCode: string | number): CountryInfo[] {
  const code = normalizeCallingCode(callingCode);
  return code ? findCountriesByCallingCode(code).map(toCountryInfo) : [];
}

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Case/diacritic-insensitive search by country name, ISO alpha-2, ISO alpha-3 or calling code.
 * Exact code matches come first (primary country first for shared calling codes), then names
 * starting with the query, then names containing it.
 */
export function searchCountries(query: string): CountryInfo[] {
  const q = fold(toText(query));
  if (!q) return [];
  const digits = /^\+?\d{1,4}$/.test(q) ? q.replace("+", "") : null;
  const scored: Array<{ score: number; country: CountryPhoneData }> = [];
  for (const country of countryPhoneData) {
    const name = fold(country.countryName);
    let score = -1;
    if (q === country.countryCode.toLowerCase() || q === country.countryCode3.toLowerCase())
      score = 0;
    else if (digits !== null && digits === country.countryCallingCode) {
      score = findCountriesByCallingCode(digits)[0] === country ? 1 : 1.5;
    } else if (name === q) score = 0;
    else if (name.startsWith(q)) score = 2;
    else if (name.split(/[\s,()'-]+/).some((word) => word.startsWith(q))) score = 3;
    else if (name.includes(q)) score = 4;
    if (score >= 0) scored.push({ score, country });
  }
  return scored
    .sort(
      (a, b) =>
        a.score - b.score || a.country.countryName.localeCompare(b.country.countryName, "en"),
    )
    .map(({ country }) => toCountryInfo(country));
}

/**
 * Looks up a country by calling code and/or ISO country code (case-insensitive).
 * When both are given they must belong to the same country; the country code decides between
 * countries sharing a calling code. With only a calling code, the primary country is returned.
 */
export function getCountryData(
  callingCode?: string | number | null,
  countryCode?: string | null,
): CountryDataResult {
  const rawCalling = toText(callingCode);
  const rawCountry = toText(countryCode);
  if (!rawCalling && !rawCountry) {
    return {
      status: false,
      error: "Please provide either calling code or country code",
      data: null,
    };
  }

  let calling: string | null = null;
  if (rawCalling) {
    calling = normalizeCallingCode(rawCalling);
    if (!calling) return { status: false, error: "Invalid calling code", data: null };
  }

  let country: CountryPhoneData | undefined;
  if (rawCountry) {
    const iso = normalizeCountryCode(rawCountry);
    if (!iso) return { status: false, error: "Invalid country code", data: null };
    country = findCountry(iso);
  } else if (calling) {
    country = findCountriesByCallingCode(calling)[0];
  }

  if (!country) {
    return { status: false, error: "Country data not found for the provided codes", data: null };
  }
  if (calling && country.countryCallingCode !== calling) {
    return {
      status: false,
      error: "The provided calling code and country code do not match the same country",
      data: null,
    };
  }
  return { status: true, error: null, data: toCountryInfo(country) };
}
