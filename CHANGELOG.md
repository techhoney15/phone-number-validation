# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-23

### Added

- `isValidPhoneNumber(phone, country?)` returns a boolean.
- `parsePhoneNumber(phone, country?)` returns the parsed `PhoneData` or `null`.
- `formatPhoneNumber(input, format?, country?)` supports the `E164`, `INTERNATIONAL`, `NATIONAL` and
  `RFC3966` formats.
- `getAllCountries()`, `getCountriesByCallingCode(code)`, `searchCountries(query)` and
  `getFlagEmoji(countryCode)`.
- New result fields: `e164`, `nationalNumber`, `flag` and `formalPhoneNumberWithPlus` (the correctly
  spelled field).
- An `errorCode` on every result (for example `INVALID_LENGTH` or `CODE_MISMATCH`), so you can branch
  or translate messages without matching the error text.
- National input is understood when the country is known. The package strips a trunk `0`
  (`07700 900123` for GB) or a calling code typed without `+` (`919876543210` for IN).
- More input forms are accepted: the `00` international prefix, the `+44 (0)…` notation, `tel:`
  URIs, numeric `phone` and `callingCode` values, and a bare string such as
  `validatePhoneNumber("+91…")`.
- ISO alpha-3 country codes are accepted (`"IND"`).
- Full TypeScript types are exported: `PhoneNumberInput`, `PhoneValidationResult`, `PhoneData`,
  `CountryInfo`, `PhoneFormat`, `PhoneErrorCode`, `CountryPhoneData` and others.
- The package ships both ESM and CommonJS builds with an `exports` map and separate `.d.ts` / `.d.cts`
  types, and it is marked `sideEffects: false`.
- Tests (Vitest), CI on Node 20, 22, 24 and 26 plus a Node 18 smoke test, and publishing with npm
  provenance.

### Fixed

- Lowercase country codes (`"in"`) were rejected.
- Calling codes shared by several countries now resolve correctly. Previously
  `{ callingCode: "+1", countryCode: "CA" }` reported a mismatch and `+1 416…` was not detected as
  Canada. All shared codes are handled: +1, +7, +39, +44, +47, +61, +212, +262, +358, +590, +599
  and +672.
- Auto-detection now tries every country that uses a calling code, not only the first one in the
  list.
- `.` and `/` separators (and Unicode dashes) are now stripped.
- Debug `console.log` output has been removed.
- `validatePhoneNumber()` called with no argument threw a `TypeError`. It now returns a "Phone number
  is required" error.
- `getCountryData` was case-sensitive and returned inconsistent shapes (a raw object, an error object
  or `undefined`).
- `standardizedPhoneNumber` now always uses the sanitized number.
- Countries without mobile prefix data are treated as having no prefix restriction.
- Mobile number data for 22 countries was outdated and rejected real mobile numbers. Lengths and
  prefixes were added (nothing removed) for AG, AR, AT, AX, AZ, BJ (new 10-digit `01` numbers), CL,
  GG, GM, GW, KI, LI, LR, NF, NU, SH, SJ, SM, SO, TO, TV and VA.
- Antarctica (AQ) had no length or prefix data, so it accepted any `+672` number. It is now limited
  to the Australian Antarctic Territory range (`+672 1x xxxx`).

### Changed

- `getCountryData(callingCode?, countryCode?)` now always returns `{ status, error, data }`. The
  `data` object includes `countryCallingCodeWithPlus` and `flag`.
- When only a calling code is given, `getCountryData` returns the primary country (+1 → US,
  +44 → GB, +7 → RU and so on).
- Some error messages are clearer. Length and prefix errors now name the country, for example
  `Invalid phone number length for India (IN), it should be 10 digits`.
- The package targets ES2018 and requires Node.js 18 or newer.
- There are no runtime dependencies.

### Breaking changes and migration

1. **`getCountryData` return shape.** In v1 it returned the raw country object. In v2 it returns a
   result object, so read `.data` (and check `.status`):

   ```js
   // v1
   const country = getCountryData("91");
   country.countryName;
   // v2
   const { status, data } = getCountryData("91");
   if (status) data.countryName;
   ```

2. **Error messages.** Length and prefix messages changed wording. If you matched on `error` text,
   switch to the new `errorCode` field (`"INVALID_LENGTH"`, `"INVALID_PREFIX"` and so on).
3. **`formalPhoneNumerWithPlus`** (misspelled) still works but is deprecated. Use
   `formalPhoneNumberWithPlus`.
4. **Numbers that used to be rejected are now valid.** This affects lowercase or alpha-3 country
   codes, national numbers with a trunk `0`, numbers separated with `.` or `/`, `00` prefixes and
   territories sharing a calling code. If you relied on those rejections, add your own checks.
5. **Module format.** The package now ships real CommonJS. `require("phone-number-validation-js")`
   returns the module object, so use
   `const { validatePhoneNumber } = require("phone-number-validation-js")` (or `.default`).
   Deep imports such as `phone-number-validation-js/dist/data/countryData.js` are blocked by the
   `exports` map. Use `getAllCountries()` instead.
6. **Node.js 18 or newer** is required.

## [1.0.4] - 2025-06-30

- Last v1 release.

[2.0.0]: https://github.com/techhoney15/phone-number-validation/releases/tag/v2.0.0
[1.0.4]: https://www.npmjs.com/package/phone-number-validation-js/v/1.0.4
