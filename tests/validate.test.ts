import { afterEach, describe, expect, it, vi } from "vitest";
import validatePhoneNumber, { validatePhoneNumber as named } from "../src/index";

const ok = (input: Parameters<typeof validatePhoneNumber>[0]) => {
  const result = validatePhoneNumber(input);
  if (!result.status) throw new Error(`expected valid, got: ${result.error}`);
  return result.data;
};

const err = (input: Parameters<typeof validatePhoneNumber>[0]) => {
  const result = validatePhoneNumber(input);
  if (result.status) throw new Error(`expected invalid, got ${result.data.e164}`);
  return result;
};

describe("exports", () => {
  it("default and named export are the same function", () => {
    expect(validatePhoneNumber).toBe(named);
  });
});

describe("country data", () => {
  it.each([
    ["AT", "664123456"],
    ["CL", "221234567"],
    ["BJ", "0195123456"],
    ["NF", "381234"],
    ["VA", "3123456789"],
    ["SO", "71123456"],
  ])("accepts a current %s mobile number", (countryCode, phone) => {
    expect(ok({ countryCode, phone }).countryCode).toBe(countryCode);
  });

  it("keeps numbers that were valid before the data update", () => {
    expect(ok({ countryCode: "BJ", phone: "97123456" }).e164).toBe("+22997123456");
    expect(ok({ countryCode: "NF", phone: "51234" }).e164).toBe("+67251234");
  });

  it("resolves +672 to Norfolk Island and no longer accepts any +672 number as Antarctica", () => {
    expect(ok({ phone: "+672381234" }).countryCode).toBe("NF");
    expect(ok({ phone: "+672123456" }).countryCode).toBe("AQ");
    expect(err({ phone: "+67299999999" }).errorCode).toBe("COUNTRY_NOT_DETECTED");
  });
});

describe("v1 bug fixes", () => {
  afterEach(() => vi.restoreAllMocks());

  it("accepts lowercase country codes", () => {
    expect(ok({ countryCode: "in", phone: "9876543210" }).countryCode).toBe("IN");
  });

  it("accepts ISO alpha-3 country codes", () => {
    expect(ok({ countryCode: "ind", phone: "9876543210" }).countryCode).toBe("IN");
  });

  it("resolves shared calling code +1 with country code CA", () => {
    expect(ok({ callingCode: "+1", countryCode: "CA", phone: "416 555 0123" }).countryCode).toBe(
      "CA",
    );
  });

  it("auto-detects Canada from +1 numbers", () => {
    expect(ok({ phone: "+14165550123" }).countryCode).toBe("CA");
  });

  it("strips the trunk 0 for national numbers", () => {
    const data = ok({ countryCode: "GB", phone: "07700900123" });
    expect(data.nationalNumber).toBe("7700900123");
    expect(data.e164).toBe("+447700900123");
  });

  it("does not log to the console", () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    validatePhoneNumber({ phone: "+919876543210" });
    validatePhoneNumber({ countryCode: "IN", phone: "9876543210" });
    validatePhoneNumber({ phone: "garbage" });
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("does not throw without arguments", () => {
    expect(validatePhoneNumber()).toEqual({
      status: false,
      error: "Phone number is required",
      errorCode: "PHONE_REQUIRED",
      data: null,
    });
    expect(validatePhoneNumber(null as unknown as string).errorCode).toBe("PHONE_REQUIRED");
  });

  it("strips dot, slash and other separators", () => {
    expect(ok({ countryCode: "IN", phone: "98765.43210" }).phone).toBe("9876543210");
    expect(ok({ countryCode: "IN", phone: "(98765) 432/10" }).phone).toBe("9876543210");
    expect(ok({ countryCode: "IN", phone: "98765\u201343210" }).phone).toBe("9876543210");
  });

  it("returns correctly spelled field plus deprecated alias and sanitized standardized number", () => {
    const data = ok({ callingCode: "91", phone: "+91 98765-43210" });
    expect(data.formalPhoneNumberWithPlus).toBe("+91 9876543210");
    expect(data.formalPhoneNumerWithPlus).toBe("+91 9876543210");
    expect(data.standardizedPhoneNumber).toBe("+91 9876543210");
  });

  it("treats countries without prefix data as unrestricted", () => {
    expect(ok({ countryCode: "FO", phone: "123456" }).e164).toBe("+298123456");
  });
});

describe("result shape", () => {
  it("returns the full data object", () => {
    expect(validatePhoneNumber({ countryCode: "IN", phone: "98765 43210" })).toEqual({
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
        standardizedPhoneNumber: "+91 9876543210",
      },
    });
  });
});

describe("input forms", () => {
  it("accepts numeric phone and calling code", () => {
    expect(ok({ callingCode: 91, phone: 9876543210 }).e164).toBe("+919876543210");
    expect(ok({ phone: 919876543210 }).e164).toBe("+919876543210");
  });

  it("accepts a bare string", () => {
    expect(ok("+44 7700 900123").countryCode).toBe("GB");
  });

  it("accepts 00 international prefix", () => {
    expect(ok({ phone: "00 91 98765 43210" }).countryCode).toBe("IN");
    expect(ok({ countryCode: "IN", phone: "0091 9876543210" }).nationalNumber).toBe("9876543210");
    expect(ok({ callingCode: "0044", phone: "7700900123" }).countryCode).toBe("GB");
  });

  it("accepts +CC (0) notation and tel: URIs", () => {
    expect(ok({ phone: "+44 (0)7700 900123" }).e164).toBe("+447700900123");
    expect(ok({ phone: "tel:+1-416-555-0123" }).countryCode).toBe("CA");
  });

  it("strips a calling code typed without + when a country is known", () => {
    expect(ok({ countryCode: "IN", phone: "919876543210" }).nationalNumber).toBe("9876543210");
    expect(ok({ callingCode: "1", phone: "1 416 555 0123" }).countryCode).toBe("CA");
  });

  it("only strips the trunk 0 when the remaining number is valid", () => {
    // Without the 0 only 9 digits remain, so the number is checked as written.
    expect(err({ countryCode: "IN", phone: "0987654321" }).error).toBe(
      "Phone number for India (IN) must start with one of: 6, 7, 8, 9",
    );
  });
});

describe("shared calling codes", () => {
  it.each([
    ["+1 212 555 0123", "US"],
    ["+1 787 555 1234", "PR"],
    ["+1 441 355 1234", "BM"],
    ["+7 916 123 4567", "RU"],
    ["+7 701 123 4567", "KZ"],
    ["+61 412 345 678", "AU"],
    ["+44 7797 123456", "GB"],
    ["+39 312 345 6789", "IT"],
  ])("%s resolves to %s", (phone, country) => {
    expect(ok({ phone }).countryCode).toBe(country);
  });

  it("uses the primary country for calling-code-only input (+44 → GB, not Jersey)", () => {
    expect(ok({ callingCode: "44", phone: "07797 123456" }).countryCode).toBe("GB");
  });

  it("country code wins for territories sharing a code (+44 Jersey)", () => {
    const data = ok({ countryCode: "JE", phone: "07797 123456" });
    expect(data.countryName).toBe("Jersey");
    expect(data.e164).toBe("+447797123456");
    expect(err({ countryCode: "JE", phone: "07123 456789" }).error).toBe(
      "Phone number for Jersey (JE) must start with one of: 7797, 7700, 7829",
    );
  });

  it("reports errors against the primary country for calling-code-only input", () => {
    expect(err({ callingCode: "1", phone: "0000000000" }).error).toBe(
      "Phone number does not start with a valid prefix for United States (US)",
    );
  });
});

describe("errors", () => {
  it.each([
    [{ phone: "" }, "PHONE_REQUIRED", "Phone number is required"],
    [{ phone: "   " }, "PHONE_REQUIRED", "Phone number is required"],
    [{ phone: "abc123" }, "INVALID_PHONE", "Invalid phone number"],
    [{ phone: "+91 98765 4321x" }, "INVALID_PHONE", "Invalid phone number"],
    [{ phone: "+1234" }, "INVALID_LENGTH", "Invalid phone number length"],
    [{ phone: "+1234567890123456" }, "INVALID_LENGTH", "Invalid phone number length"],
    [
      { countryCode: "IN", phone: "98765432101234" },
      "INVALID_LENGTH",
      "Invalid phone number length for India (IN), it should be 10 digits",
    ],
    [
      { countryCode: "IN", phone: "5876543210" },
      "INVALID_PREFIX",
      "Phone number for India (IN) must start with one of: 6, 7, 8, 9",
    ],
    [{ callingCode: "abc", phone: "9876543210" }, "INVALID_CALLING_CODE", "Invalid calling code"],
    [{ callingCode: "12345", phone: "9876543210" }, "INVALID_CALLING_CODE", "Invalid calling code"],
    [{ countryCode: "I1", phone: "9876543210" }, "INVALID_COUNTRY_CODE", "Invalid country code"],
    [{ countryCode: "INDIA", phone: "9876543210" }, "INVALID_COUNTRY_CODE", "Invalid country code"],
    [
      { countryCode: "ZZ", phone: "9876543210" },
      "COUNTRY_NOT_FOUND",
      "Country data not found for the provided codes",
    ],
    [
      { callingCode: "999", phone: "9876543210" },
      "COUNTRY_NOT_FOUND",
      "Country data not found for the provided codes",
    ],
    [
      { callingCode: "91", countryCode: "US", phone: "9876543210" },
      "CODE_MISMATCH",
      "The provided calling code and country code do not match the same country",
    ],
    [
      { countryCode: "IN", phone: "+44 7700 900123" },
      "CODE_MISMATCH",
      "The phone number's calling code does not match the provided country (+91)",
    ],
    [
      { phone: "0987654321" },
      "COUNTRY_NOT_DETECTED",
      "Could not determine country from phone number, please provide calling code or country code",
    ],
  ] as const)("%j → %s", (input, errorCode, error) => {
    expect(validatePhoneNumber(input)).toEqual({ status: false, error, errorCode, data: null });
  });
});
