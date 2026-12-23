import { validatePhoneNumber } from "./resolve";

export { validatePhoneNumber, isValidPhoneNumber, parsePhoneNumber } from "./resolve";
export { formatPhoneNumber } from "./format";
export {
  getCountryData,
  getAllCountries,
  getCountriesByCallingCode,
  searchCountries,
  getFlagEmoji,
} from "./countries";
export type {
  CountryDataResult,
  CountryInfo,
  CountryPhoneData,
  PhoneData,
  PhoneErrorCode,
  PhoneFormat,
  PhoneInput,
  PhoneNumberInput,
  PhoneValidationFailure,
  PhoneValidationResult,
  PhoneValidationSuccess,
} from "./types";

export default validatePhoneNumber;
