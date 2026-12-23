# phone-number-validation-js

Validate, parse and format phone numbers for **242 countries and territories**. You can pass an ISO
country code, a calling code or a full international number. The package has **zero dependencies**,
ships ESM and CommonJS builds, and is fully typed.

[![npm version](https://img.shields.io/npm/v/phone-number-validation-js.svg)](https://www.npmjs.com/package/phone-number-validation-js)
[![npm downloads](https://img.shields.io/npm/dm/phone-number-validation-js.svg)](https://www.npmjs.com/package/phone-number-validation-js)
[![bundle size](https://img.shields.io/bundlephobia/minzip/phone-number-validation-js)](https://bundlephobia.com/package/phone-number-validation-js)
[![CI](https://github.com/techhoney15/phone-number-validation/actions/workflows/ci.yml/badge.svg)](https://github.com/techhoney15/phone-number-validation/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/phone-number-validation-js.svg)](./LICENSE)
[![types](https://img.shields.io/npm/types/phone-number-validation-js.svg)](https://www.npmjs.com/package/phone-number-validation-js)

```js
import { isValidPhoneNumber, formatPhoneNumber } from "phone-number-validation-js";

isValidPhoneNumber("+1 (416) 555-0123"); // => true
formatPhoneNumber("07700 900123", "E164", "GB"); // => "+447700900123"
```

## Highlights

- **Zero runtime dependencies.** It is tree-shakeable (`sideEffects: false`) and works in Node.js
  18+, browsers, React Native, Deno and Bun.
- **ESM and CommonJS** builds, with an `exports` map and types for both (`.d.ts` and `.d.cts`).
- **Flexible input.** Country codes are case-insensitive and can be ISO alpha-2 or alpha-3 (`in`,
  `IN`, `IND`). Calling codes can be written as `+91`, `91`, `0091` or the number `91`. Numbers can
  be national (`07700 900123`) or international (`+44 7700 900123`, `0044…`, `tel:+44…`), with any
  separators (space `-` `.` `/` `(` `)`).
- **Shared calling codes are resolved.** For example, `+1 416…` is detected as Canada, `+7 701…` as
  Kazakhstan, and you can pass `countryCode: "JE"` for Jersey on `+44`.
- **Useful output.** Results include E.164, international, national and RFC 3966 formats, the
  country name, ISO codes and the flag emoji.
- **Predictable results.** Functions never throw. They return a `{ status, error, errorCode, data }`
  object or a boolean, and never log to the console.

## Table of contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [API reference](#api-reference)
  - [validatePhoneNumber](#validatephonenumberinput)
  - [isValidPhoneNumber](#isvalidphonenumberphone-country)
  - [parsePhoneNumber](#parsephonenumberphone-country)
  - [formatPhoneNumber](#formatphonenumberinput-format-country)
  - [getCountryData](#getcountrydatacallingcode-countrycode)
  - [getAllCountries](#getallcountries)
  - [getCountriesByCallingCode](#getcountriesbycallingcodecallingcode)
  - [searchCountries](#searchcountriesquery)
  - [getFlagEmoji](#getflagemojicountrycode)
- [Result shape and error messages](#result-shape-and-error-messages)
- [How input is interpreted](#how-input-is-interpreted)
- [TypeScript types](#typescript-types)
- [Framework recipes](#framework-recipes)
- [Migrating from v1 to v2](#migrating-from-v1-to-v2)
- [Limitations and FAQ](#limitations-and-faq)
- [Contributing](#contributing)
- [Changelog](#changelog)
- [License](#license)

## Installation

```bash
npm install phone-number-validation-js
# or
yarn add phone-number-validation-js
# or
pnpm add phone-number-validation-js
# or
bun add phone-number-validation-js
```

## Quick start

**ES modules**

```js
import validatePhoneNumber, {
  isValidPhoneNumber,
  formatPhoneNumber,
} from "phone-number-validation-js";

isValidPhoneNumber("+91 98765 43210"); // => true
isValidPhoneNumber("07700 900123", "GB"); // => true
formatPhoneNumber("416.555.0123", "INTERNATIONAL", "CA"); // => "+1 416-555-0123"
validatePhoneNumber({ countryCode: "in", phone: "98765-43210" }).data.e164; // => "+919876543210"
```

**CommonJS**

```js
const { validatePhoneNumber, getCountryData } = require("phone-number-validation-js");

validatePhoneNumber({ callingCode: "+1", phone: "416 555 0123" }).data.countryName; // => "Canada"
getCountryData(undefined, "jp").data.countryCallingCodeWithPlus; // => "+81"
```

> With `require()`, the default export is also available as `.default`.

**TypeScript**

```ts
import {
  validatePhoneNumber,
  type PhoneData,
  type PhoneValidationResult,
} from "phone-number-validation-js";

const result: PhoneValidationResult = validatePhoneNumber({
  countryCode: "GB",
  phone: "07700 900123",
});

if (result.status) {
  const data: PhoneData = result.data; // narrowed: data is non-null when status is true
  console.log(data.e164); // "+447700900123"
} else {
  console.log(result.errorCode, result.error); // narrowed: error is a string
}
```

## API reference

All functions are named exports. `validatePhoneNumber` is also the default export.

| Function                                                             | Returns                 | Purpose                                     |
| -------------------------------------------------------------------- | ----------------------- | ------------------------------------------- |
| [`validatePhoneNumber`](#validatephonenumberinput)                   | `PhoneValidationResult` | Full validation with details or an error    |
| [`isValidPhoneNumber`](#isvalidphonenumberphone-country)             | `boolean`               | Quick yes/no check                          |
| [`parsePhoneNumber`](#parsephonenumberphone-country)                 | `PhoneData \| null`     | Parsed details, or `null`                   |
| [`formatPhoneNumber`](#formatphonenumberinput-format-country)        | `string \| null`        | E.164 / international / national / RFC 3966 |
| [`getCountryData`](#getcountrydatacallingcode-countrycode)           | `CountryDataResult`     | Look up one country                         |
| [`getAllCountries`](#getallcountries)                                | `CountryInfo[]`         | All 242 countries, sorted by name           |
| [`getCountriesByCallingCode`](#getcountriesbycallingcodecallingcode) | `CountryInfo[]`         | Every country that uses a calling code      |
| [`searchCountries`](#searchcountriesquery)                           | `CountryInfo[]`         | Search by name, ISO code or calling code    |
| [`getFlagEmoji`](#getflagemojicountrycode)                           | `string`                | Flag emoji for an ISO alpha-2 code          |

### `validatePhoneNumber(input?)`

```ts
function validatePhoneNumber(input?: PhoneNumberInput | string | number): PhoneValidationResult;
```

| Parameter           | Type               | Description                                                                                         |
| ------------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `input.phone`       | `string \| number` | **Required.** National (`"07700 900123"`) or international (`"+44 7700 900123"`, `"0044…"`) number. |
| `input.countryCode` | `string`           | Optional ISO alpha-2 or alpha-3 code, case-insensitive (`"GB"`, `"gb"`, `"GBR"`).                   |
| `input.callingCode` | `string \| number` | Optional calling code (`"+44"`, `"44"`, `"0044"`, `44`).                                            |
| `input` (shorthand) | `string \| number` | A bare phone number, the same as `{ phone: input }`.                                                |

If you give no code, the country is detected from the international number. When you give both
codes they must agree, and `countryCode` decides between countries that share a calling code.

**Valid number**

```js
validatePhoneNumber({ callingCode: "+91", countryCode: "IN", phone: "98765 43210" });
/* =>
{
  status: true,
  error: null,
  errorCode: null,
  message: "Phone number is valid for India (IN)",
  data: {
    countryCode: "IN",
    countryCode3: "IND",
    countryCallingCode: "91",
    countryCallingCodeWithPlus: "+91",
    countryName: "India",
    flag: "🇮🇳",
    phone: "9876543210",
    nationalNumber: "9876543210",
    e164: "+919876543210",
    formalPhoneNumber: "91 9876543210",
    formalPhoneNumberWithPlus: "+91 9876543210",
    formalPhoneNumerWithPlus: "+91 9876543210",
    standardizedPhoneNumber: "+91 9876543210"
  }
}
*/
```

**Auto-detecting the country and handling national input**

```js
validatePhoneNumber({ phone: "+1 416 555 0123" }).data.countryCode; // => "CA"
validatePhoneNumber({ phone: "0044 7700 900123" }).data.countryName; // => "United Kingdom"
validatePhoneNumber({ countryCode: "GB", phone: "07700 900123" }).data.e164; // => "+447700900123"
validatePhoneNumber({ countryCode: "DE", phone: "0151 23456789" }).data.nationalNumber; // => "15123456789"
validatePhoneNumber({ countryCode: "JE", phone: "07797 123456" }).data.countryName; // => "Jersey"
validatePhoneNumber("+33 6 12 34 56 78").data.flag; // => "🇫🇷"
```

**Invalid numbers**

```js
validatePhoneNumber({ countryCode: "IN", phone: "12345" });
/* =>
{
  status: false,
  error: "Invalid phone number length for India (IN), it should be 10 digits",
  errorCode: "INVALID_LENGTH",
  data: null
}
*/

validatePhoneNumber({ countryCode: "IN", phone: "5876543210" }).error;
// => "Phone number for India (IN) must start with one of: 6, 7, 8, 9"

validatePhoneNumber({ callingCode: "91", countryCode: "US", phone: "9876543210" }).errorCode; // => "CODE_MISMATCH"
validatePhoneNumber().error; // => "Phone number is required"
```

### `isValidPhoneNumber(phone, country?)`

```ts
function isValidPhoneNumber(phone: PhoneInput, country?: string | number): boolean;
```

| Parameter | Type                                   | Description                                                                     |
| --------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| `phone`   | `string \| number \| PhoneNumberInput` | The number, or a full input object.                                             |
| `country` | `string \| number`                     | Optional hint: an ISO code (`"GB"`, `"gbr"`) or a calling code (`"+44"`, `44`). |

```js
isValidPhoneNumber("+44 7700 900123"); // => true
isValidPhoneNumber("7700 900123", "+44"); // => true
isValidPhoneNumber("+44 7700 900123", "IN"); // => false
isValidPhoneNumber("12345"); // => false
```

### `parsePhoneNumber(phone, country?)`

```ts
function parsePhoneNumber(phone: PhoneInput, country?: string | number): PhoneData | null;
```

It takes the same parameters as `isValidPhoneNumber`. It returns the [`data`](#phonedata) object
for a valid number, or `null` for an invalid one.

```js
parsePhoneNumber("+61 412 345 678");
/* =>
{
  countryCode: "AU",
  countryCode3: "AUS",
  countryCallingCode: "61",
  countryCallingCodeWithPlus: "+61",
  countryName: "Australia",
  flag: "🇦🇺",
  phone: "412345678",
  nationalNumber: "412345678",
  e164: "+61412345678",
  formalPhoneNumber: "61 412345678",
  formalPhoneNumberWithPlus: "+61 412345678",
  formalPhoneNumerWithPlus: "+61 412345678",
  standardizedPhoneNumber: "+61 412345678"
}
*/

parsePhoneNumber("98765 43210", "IN").e164; // => "+919876543210"
parsePhoneNumber("not a number"); // => null
```

### `formatPhoneNumber(input, format?, country?)`

```ts
function formatPhoneNumber(
  input: PhoneInput,
  format?: PhoneFormat, // "E164" | "INTERNATIONAL" | "NATIONAL" | "RFC3966", default "E164"
  country?: string | number,
): string | null;
```

| Parameter | Type                                   | Description                              |
| --------- | -------------------------------------- | ---------------------------------------- |
| `input`   | `string \| number \| PhoneNumberInput` | The number, or a full input object.      |
| `format`  | `PhoneFormat`                          | The output format. Defaults to `"E164"`. |
| `country` | `string \| number`                     | Optional ISO code or calling code hint.  |

It returns `null` when the number is invalid. NANP numbers (+1) are grouped in the standard
`(XXX) XXX-XXXX` style. Other countries are output without digit grouping (see
[Limitations](#limitations-and-faq)).

| Format          | India (`98765 43210`, `IN`) | Canada (`416.555.0123`, `CA`) |
| --------------- | --------------------------- | ----------------------------- |
| `E164`          | `+919876543210`             | `+14165550123`                |
| `INTERNATIONAL` | `+91 9876543210`            | `+1 416-555-0123`             |
| `NATIONAL`      | `9876543210`                | `(416) 555-0123`              |
| `RFC3966`       | `tel:+91-9876543210`        | `tel:+1-416-555-0123`         |

```js
formatPhoneNumber("+1 416 555 0123", "NATIONAL"); // => "(416) 555-0123"
formatPhoneNumber({ countryCode: "IN", phone: "098765 43210" }, "RFC3966"); // => "tel:+91-9876543210"
formatPhoneNumber("0151 23456789", "INTERNATIONAL", "DE"); // => "+49 15123456789"
formatPhoneNumber("12", "E164"); // => null
```

### `getCountryData(callingCode?, countryCode?)`

```ts
function getCountryData(
  callingCode?: string | number | null,
  countryCode?: string | null,
): CountryDataResult; // { status: true; error: null; data: CountryInfo } | { status: false; error: string; data: null }
```

| Parameter     | Type               | Description                                                       |
| ------------- | ------------------ | ----------------------------------------------------------------- |
| `callingCode` | `string \| number` | `"+91"`, `"91"` or `91`. Shared codes return the primary country. |
| `countryCode` | `string`           | ISO alpha-2 or alpha-3, case-insensitive. Takes precedence.       |

```js
getCountryData("+91");
/* =>
{
  status: true,
  error: null,
  data: {
    countryCode: "IN",
    countryCode3: "IND",
    countryCallingCode: "91",
    countryCallingCodeWithPlus: "+91",
    countryName: "India",
    flag: "🇮🇳",
    mobile_begin_with: ["6", "7", "8", "9"],
    phone_number_lengths: [10]
  }
}
*/

getCountryData(undefined, "us").data.countryName; // => "United States"
getCountryData("+1", "ca").data.countryName; // => "Canada"
getCountryData("+44").data.countryCode; // => "GB"
getCountryData(); // => { status: false, error: "Please provide either calling code or country code", data: null }
getCountryData("91", "US").error; // => "The provided calling code and country code do not match the same country"
```

### `getAllCountries()`

```ts
function getAllCountries(): CountryInfo[];
```

It returns all 242 countries and territories, sorted by name. Each call returns fresh copies, so
mutating the result is safe. This is useful for building a country picker.

```js
getAllCountries().length; // => 242
getAllCountries()
  .slice(0, 3)
  .map((c) => `${c.flag} ${c.countryName} (${c.countryCallingCodeWithPlus})`);
// => ["🇦🇫 Afghanistan (+93)", "🇦🇽 Åland Islands (+358)", "🇦🇱 Albania (+355)"]
```

### `getCountriesByCallingCode(callingCode)`

```ts
function getCountriesByCallingCode(callingCode: string | number): CountryInfo[];
```

It returns every country that uses the calling code, with the primary country first. Unknown or
invalid codes return `[]`.

```js
getCountriesByCallingCode("+44").map((c) => c.countryCode); // => ["GB", "GG", "IM", "JE"]
getCountriesByCallingCode(7).map((c) => c.countryName); // => ["Russian Federation", "Kazakhstan"]
getCountriesByCallingCode(1).length; // => 25
getCountriesByCallingCode("999"); // => []
```

### `searchCountries(query)`

```ts
function searchCountries(query: string): CountryInfo[];
```

The search ignores case and accents. It matches ISO alpha-2, ISO alpha-3, the calling code (`"44"`
or `"+44"`) and the country name. Exact code matches come first, then names that start with the
query, then names that contain it.

```js
searchCountries("gb").map((c) => c.countryName); // => ["United Kingdom"]
searchCountries("ind").map((c) => c.countryCode); // => ["IN", "ID"]
searchCountries("united").map((c) => c.countryCode); // => ["AE", "GB", "US", "TZ"]
searchCountries("aland")[0].countryName; // => "Åland Islands"
searchCountries("+44").map((c) => c.countryCode); // => ["GB", "GG", "IM", "JE"]
```

### `getFlagEmoji(countryCode)`

```ts
function getFlagEmoji(countryCode: string): string;
```

```js
getFlagEmoji("in"); // => "🇮🇳"
getFlagEmoji("BR"); // => "🇧🇷"
getFlagEmoji("IND"); // => ""
```

## Result shape and error messages

`validatePhoneNumber` always returns one of these two shapes. Check `status` to tell them apart.

```ts
type PhoneValidationResult =
  | { status: true; error: null; errorCode: null; message: string; data: PhoneData }
  | { status: false; error: string; errorCode: PhoneErrorCode; data: null };
```

### `PhoneData`

| Field                        | Example (`+91 98765 43210`) | Description                                                  |
| ---------------------------- | --------------------------- | ------------------------------------------------------------ |
| `countryCode`                | `"IN"`                      | ISO 3166-1 alpha-2                                           |
| `countryCode3`               | `"IND"`                     | ISO 3166-1 alpha-3                                           |
| `countryCallingCode`         | `"91"`                      | Calling code without `+`                                     |
| `countryCallingCodeWithPlus` | `"+91"`                     | Calling code with `+`                                        |
| `countryName`                | `"India"`                   | English name                                                 |
| `flag`                       | `"🇮🇳"`                      | Flag emoji                                                   |
| `phone`                      | `"9876543210"`              | National number (digits only, no trunk `0`)                  |
| `nationalNumber`             | `"9876543210"`              | Same as `phone`                                              |
| `e164`                       | `"+919876543210"`           | [E.164](https://en.wikipedia.org/wiki/E.164); store this one |
| `formalPhoneNumber`          | `"91 9876543210"`           | Calling code and number, separated by a space                |
| `formalPhoneNumberWithPlus`  | `"+91 9876543210"`          | The same, with `+`                                           |
| `formalPhoneNumerWithPlus`   | `"+91 9876543210"`          | **Deprecated** v1 typo, kept for compatibility               |
| `standardizedPhoneNumber`    | `"+91 9876543210"`          | Same as `formalPhoneNumberWithPlus`                          |

### Error messages

Checks run in this order, and the first failure is returned: phone required, calling code format,
country code format, phone characters, country lookup, code agreement, then length and prefix.

| `errorCode`            | `error`                                                                                      | When                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `PHONE_REQUIRED`       | `Phone number is required`                                                                   | `phone` is missing or empty                                                           |
| `INVALID_CALLING_CODE` | `Invalid calling code`                                                                       | `callingCode` is not 1–4 digits                                                       |
| `INVALID_COUNTRY_CODE` | `Invalid country code`                                                                       | `countryCode` is not 2–3 letters                                                      |
| `INVALID_PHONE`        | `Invalid phone number`                                                                       | The number contains letters or other non-separator characters                         |
| `COUNTRY_NOT_FOUND`    | `Country data not found for the provided codes`                                              | The ISO or calling code is well-formed but unknown (`"ZZ"`, `"999"`)                  |
| `CODE_MISMATCH`        | `The provided calling code and country code do not match the same country`                   | `callingCode` and `countryCode` disagree                                              |
| `CODE_MISMATCH`        | `The phone number's calling code does not match the provided country (+91)`                  | An international number (`+44…`) is given with a different country                    |
| `INVALID_LENGTH`       | `Invalid phone number length`                                                                | No country given, and the number has fewer than 5 or more than 15 digits              |
| `INVALID_LENGTH`       | `Invalid phone number length for India (IN), it should be 10 digits`                         | Wrong number of digits for the country (lengths are joined with `or`, e.g. `9 or 10`) |
| `INVALID_PREFIX`       | `Phone number for India (IN) must start with one of: 6, 7, 8, 9`                             | Wrong leading digits (up to 10 prefixes are listed)                                   |
| `INVALID_PREFIX`       | `Phone number does not start with a valid prefix for United States (US)`                     | Wrong leading digits for a country with more than 10 prefixes                         |
| `COUNTRY_NOT_DETECTED` | `Could not determine country from phone number, please provide calling code or country code` | No codes are given and no country matches                                             |

`getCountryData` returns `{ status: false, error, data: null }` with one of these messages:
`Please provide either calling code or country code`, `Invalid calling code`,
`Invalid country code`, `Country data not found for the provided codes`, or
`The provided calling code and country code do not match the same country`.

## How input is interpreted

- **Separators** are ignored: whitespace, `-`, `.`, `/`, `(`, `)` and Unicode dashes.
- **International numbers** start with `+`, `00` or `tel:+`. The calling code is read from the
  number. If you also pass a country or calling code, the number's code must match it.
- **National numbers** (no `+` or `00`) need a `countryCode` or `callingCode`. The number is
  checked as written. If that fails, a leading trunk `0` is removed (`07700 900123` → `7700900123`),
  and then a calling code typed without `+` is removed (`919876543210` → `9876543210`). A digit is
  only removed if the remaining number is valid.
- **Without any code**, plain digits are treated as an international number that starts with the
  calling code (`919876543210` → India).
- **`+CC (0)…` notation** is accepted: `+44 (0)7700 900123` → `+447700900123`.
- **Shared calling codes:**
  - With a `countryCode`, that country is used (`JE` + `07797 123456` → Jersey).
  - For **+1 (NANP)**, area codes identify the territory, so `+1 416…` resolves to Canada,
    `+1 787…` to Puerto Rico and `+1 441…` to Bermuda. Anything else resolves to the United States.
  - For other shared codes, the **primary country** is tried first: +7 Russia (Kazakhstan for
    `+7 70…`, `+7 74…` and `+7 77…`), +39 Italy, +44 United Kingdom, +47 Norway, +61 Australia, +212 Morocco, +262 Réunion,
    +358 Finland, +590 Guadeloupe, +599 Curaçao and +672 Norfolk Island. The other countries match
    only when the primary country rejects the number, or when you pass their `countryCode`.

## TypeScript types

All types are exported. Results are discriminated unions, so checking `status` narrows `data` and
`error`.

```ts
import type {
  PhoneNumberInput, // { callingCode?: string | number; countryCode?: string; phone?: string | number }
  PhoneInput, // string | number | PhoneNumberInput
  PhoneValidationResult, // PhoneValidationSuccess | PhoneValidationFailure
  PhoneValidationSuccess,
  PhoneValidationFailure,
  PhoneData, // the `data` object of a valid result
  PhoneErrorCode, // "PHONE_REQUIRED" | "INVALID_PHONE" | "INVALID_LENGTH" | ...
  PhoneFormat, // "E164" | "INTERNATIONAL" | "NATIONAL" | "RFC3966"
  CountryInfo, // country metadata + countryCallingCodeWithPlus + flag
  CountryDataResult, // return type of getCountryData
  CountryPhoneData, // raw dataset entry
} from "phone-number-validation-js";
```

## Framework recipes

### React form field

```tsx
import { useState } from "react";
import { validatePhoneNumber } from "phone-number-validation-js";

export function PhoneField({ country = "IN" }: { country?: string }) {
  const [phone, setPhone] = useState("");
  const result = phone ? validatePhoneNumber({ countryCode: country, phone }) : null;

  return (
    <label>
      Phone
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        aria-invalid={result ? !result.status : undefined}
      />
      {result && !result.status && <small role="alert">{result.error}</small>}
      {result?.status && (
        <small>
          ✓ {result.data.flag} {result.data.e164}
        </small>
      )}
    </label>
  );
}
```

### React Native `TextInput`

```jsx
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { parsePhoneNumber, formatPhoneNumber } from "phone-number-validation-js";

export function PhoneInput({ country = "US" }) {
  const [value, setValue] = useState("");
  const parsed = parsePhoneNumber(value, country);

  return (
    <View>
      <TextInput
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        value={value}
        onChangeText={setValue}
        placeholder="Phone number"
      />
      {value.length > 0 && (
        <Text>
          {parsed
            ? `${parsed.flag} ${formatPhoneNumber(value, "INTERNATIONAL", country)}`
            : "Invalid number"}
        </Text>
      )}
    </View>
  );
}
```

### Express request validator

```ts
import express from "express";
import { validatePhoneNumber } from "phone-number-validation-js";

const app = express();
app.use(express.json());

app.post("/signup", (req, res) => {
  const result = validatePhoneNumber({ countryCode: req.body.country, phone: req.body.phone });
  if (!result.status) {
    res.status(400).json({ field: "phone", code: result.errorCode, message: result.error });
    return;
  }
  // Store the canonical E.164 form.
  res.status(201).json({ phone: result.data.e164 });
});
```

### NestJS pipe

```ts
import { BadRequestException, Injectable, type PipeTransform } from "@nestjs/common";
import { validatePhoneNumber } from "phone-number-validation-js";

/** Usage: @Body("phone", new PhoneNumberPipe("IN")) phone: string */
@Injectable()
export class PhoneNumberPipe implements PipeTransform<string, string> {
  constructor(private readonly countryCode?: string) {}

  transform(value: string): string {
    const result = validatePhoneNumber({ countryCode: this.countryCode, phone: value });
    if (!result.status) throw new BadRequestException(result.error);
    return result.data.e164;
  }
}
```

### Next.js server action

```ts
"use server";

import { validatePhoneNumber } from "phone-number-validation-js";

export async function savePhone(_prev: unknown, formData: FormData) {
  const result = validatePhoneNumber({
    countryCode: String(formData.get("country") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!result.status) return { ok: false as const, error: result.error };

  // await db.user.update({ data: { phone: result.data.e164 } });
  return { ok: true as const, phone: result.data.e164 };
}
```

### Zod

```ts
import { z } from "zod";
import { isValidPhoneNumber, formatPhoneNumber } from "phone-number-validation-js";

const contactSchema = z
  .object({ country: z.string().length(2), phone: z.string() })
  .refine((v) => isValidPhoneNumber(v.phone, v.country), {
    message: "Invalid phone number",
    path: ["phone"],
  })
  // Optional: normalize to E.164 after validation.
  .transform((v) => ({ ...v, phone: formatPhoneNumber(v.phone, "E164", v.country) as string }));

contactSchema.parse({ country: "GB", phone: "07700 900123" }).phone; // => "+447700900123"
contactSchema.safeParse({ country: "GB", phone: "12345" }).success; // => false
```

### Yup

```ts
import * as yup from "yup";
import { validatePhoneNumber } from "phone-number-validation-js";

const schema = yup.object({
  country: yup.string().required(),
  phone: yup
    .string()
    .required()
    .test("phone", (value, ctx) => {
      const result = validatePhoneNumber({ countryCode: ctx.parent.country, phone: value });
      return result.status || ctx.createError({ message: result.error });
    }),
});

schema.isValidSync({ country: "IN", phone: "98765 43210" }); // => true
schema.isValidSync({ country: "IN", phone: "12345" }); // => false
```

## Migrating from v1 to v2

v2 fixes v1's bugs. Most code keeps working, but check these changes.

**1. `getCountryData` returns `{ status, error, data }`**

```js
// v1: returned the raw country object (or undefined / an error object)
const country = getCountryData("+91");
console.log(country.countryName);

// v2: always the same shape, case-insensitive, and enriched with a flag
const { status, data } = getCountryData("+91");
if (status) console.log(data.countryName, data.flag); // "India" "🇮🇳"
```

**2. Use `formalPhoneNumberWithPlus` (the typo field is deprecated)**

```js
// v1
result.data.formalPhoneNumerWithPlus; // "+91 9876543210"
// v2: the alias still works, but prefer the corrected name or e164
result.data.formalPhoneNumberWithPlus; // "+91 9876543210"
result.data.e164; // "+919876543210"
```

**3. Match on `errorCode`, not on the `error` text.** Length and prefix messages were reworded
(`Invalid phone number length, It should be of 10` → `Invalid phone number length for India (IN),
it should be 10 digits`).

```js
// v1
if (result.error?.startsWith("Invalid phone number length")) {
  /* ... */
}
// v2
if (result.errorCode === "INVALID_LENGTH") {
  /* ... */
}
```

**4. Inputs that v1 rejected are now valid.** This includes lowercase or alpha-3 country codes,
national numbers with a trunk `0`, `.` or `/` separators, `00` prefixes, `+1` numbers outside the
US, and other territories that share a calling code. Calls are also silent now, because v1 printed
debug output with `console.log`.

**5. CommonJS and deep imports.** v1 was ESM-only. v2 ships a real CommonJS build:

```js
// v2 CommonJS
const { validatePhoneNumber } = require("phone-number-validation-js");
// or: const validatePhoneNumber = require("phone-number-validation-js").default;
```

Deep imports such as `phone-number-validation-js/dist/data/countryData.js` are blocked by the
`exports` map. Use `getAllCountries()` instead.

**6. Node.js 18 or newer** is required.

See [CHANGELOG.md](./CHANGELOG.md) for the full list.

## Limitations and FAQ

**Does it check that a number exists or can receive calls or SMS?**
No. All checks are offline and based on format: length, leading digits and calling code. The
package makes no network lookups, so use an SMS or HLR service if you need to confirm a number is
reachable.

**Will landline numbers validate?**
Not always. The prefix data (`mobile_begin_with`) is aimed at **mobile** numbers. A landline
whose leading digits aren't listed for its country is rejected with `INVALID_PREFIX`. Twelve small
territories have no prefix data, so any number of the right length is accepted for them.

**How are shared calling codes such as +1, +44 or +7 resolved?**
See [How input is interpreted](#how-input-is-interpreted). The short version: pass `countryCode`
whenever you know it. Without it, +1 numbers use area codes, and every other shared code uses its
primary country first.

**Why does `NATIONAL` format return digits without spaces or a leading 0?**
Digit grouping and trunk prefixes vary by country, and v2 doesn't ship per-country formatting
metadata. NANP (+1) numbers are grouped. For every other country, `NATIONAL` returns the national
significant number. Store `e164` and format it for display as you need.

**Is this a replacement for libphonenumber?**
It's a much smaller, zero-dependency alternative that suits form validation and normalization.
If you need carrier-grade metadata (number types, per-region formatting, as-you-type formatting),
use `libphonenumber-js`.

**Do the functions throw?**
No. Invalid or missing input returns a failure result, `false`, `null` or `[]`.

## Contributing

Issues and pull requests are welcome at
[github.com/techhoney15/phone-number-validation](https://github.com/techhoney15/phone-number-validation).

```bash
npm install
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest (npm run test:watch for watch mode)
npm run build       # tsup → dist/ (ESM + CJS + .d.ts/.d.cts)
npm run check:pkg   # publint + are-the-types-wrong
npm run format      # Prettier
```

Releases are published from GitHub Actions when a `v*` tag is pushed. The workflow uses npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers) with provenance, so the package
needs a trusted publisher configured on npmjs.com for `.github/workflows/publish.yml`.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE) © Honey Kumar
