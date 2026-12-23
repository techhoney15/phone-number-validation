import { describe, expect, it } from "vitest";
import { formatPhoneNumber, isValidPhoneNumber, parsePhoneNumber } from "../src/index";

describe("isValidPhoneNumber", () => {
  it("validates with and without a country hint", () => {
    expect(isValidPhoneNumber("+91 98765 43210")).toBe(true);
    expect(isValidPhoneNumber("07700 900123", "GB")).toBe(true);
    expect(isValidPhoneNumber("07700 900123", "gbr")).toBe(true);
    expect(isValidPhoneNumber("7700 900123", "+44")).toBe(true);
    expect(isValidPhoneNumber(9876543210, 91)).toBe(true);
    expect(isValidPhoneNumber({ countryCode: "CA", phone: "4165550123" })).toBe(true);
  });

  it("rejects invalid input", () => {
    expect(isValidPhoneNumber("")).toBe(false);
    expect(isValidPhoneNumber("12345")).toBe(false);
    expect(isValidPhoneNumber("+44 7700 900123", "IN")).toBe(false);
    expect(isValidPhoneNumber("not a phone")).toBe(false);
  });
});

describe("parsePhoneNumber", () => {
  it("returns data or null", () => {
    expect(parsePhoneNumber("+1 (416) 555-0123")).toMatchObject({
      countryCode: "CA",
      nationalNumber: "4165550123",
      e164: "+14165550123",
      flag: "🇨🇦",
    });
    expect(parsePhoneNumber("123")).toBeNull();
  });
});

describe("formatPhoneNumber", () => {
  it.each([
    ["E164", "+14165550123", "+919876543210"],
    ["INTERNATIONAL", "+1 416-555-0123", "+91 9876543210"],
    ["NATIONAL", "(416) 555-0123", "9876543210"],
    ["RFC3966", "tel:+1-416-555-0123", "tel:+91-9876543210"],
  ] as const)("%s", (format, nanp, india) => {
    expect(formatPhoneNumber("416.555.0123", format, "CA")).toBe(nanp);
    expect(formatPhoneNumber({ countryCode: "IN", phone: "098765 43210" }, format)).toBe(india);
  });

  it("defaults to E164 and returns null for invalid numbers", () => {
    expect(formatPhoneNumber("+44 7700 900123")).toBe("+447700900123");
    expect(formatPhoneNumber("12", "E164")).toBeNull();
  });

  it("returns null for an unknown format at runtime", () => {
    // @ts-expect-error -- simulating untyped JS callers
    expect(formatPhoneNumber("+919876543210", "PRETTY")).toBeNull();
  });
});
