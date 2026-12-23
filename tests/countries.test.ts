import { describe, expect, it } from "vitest";
import {
  getAllCountries,
  getCountriesByCallingCode,
  getCountryData,
  getFlagEmoji,
  searchCountries,
} from "../src/index";

describe("getCountryData", () => {
  it("is case-insensitive and returns a consistent, enriched shape", () => {
    const result = getCountryData(undefined, "us");
    expect(result.status).toBe(true);
    expect(result.error).toBeNull();
    expect(result.data).toMatchObject({
      countryCode: "US",
      countryCode3: "USA",
      countryCallingCode: "1",
      countryCallingCodeWithPlus: "+1",
      countryName: "United States",
      flag: "🇺🇸",
    });
    expect(getCountryData(undefined, "ind").data?.countryCode).toBe("IN");
  });

  it("resolves shared calling codes", () => {
    expect(getCountryData("+1").data?.countryCode).toBe("US");
    expect(getCountryData("+1", "ca").data?.countryCode).toBe("CA");
    expect(getCountryData(44, "JE").data?.countryName).toBe("Jersey");
    expect(getCountryData("7").data?.countryCode).toBe("RU");
  });

  it.each([
    [[], "Please provide either calling code or country code"],
    [["abc"], "Invalid calling code"],
    [[undefined, "1N"], "Invalid country code"],
    [[undefined, "ZZ"], "Country data not found for the provided codes"],
    [["999"], "Country data not found for the provided codes"],
    [["91", "US"], "The provided calling code and country code do not match the same country"],
  ] as const)("%j → %s", (args, error) => {
    expect(getCountryData(...args)).toEqual({ status: false, error, data: null });
  });

  it("returns copies that cannot corrupt the dataset", () => {
    const first = getCountryData(undefined, "IN");
    first.data?.mobile_begin_with.push("0");
    expect(getCountryData(undefined, "IN").data?.mobile_begin_with).toEqual(["6", "7", "8", "9"]);
  });
});

describe("getAllCountries", () => {
  it("returns all 242 countries sorted by name", () => {
    const all = getAllCountries();
    expect(all).toHaveLength(242);
    expect(all[0]?.countryName).toBe("Afghanistan");
    expect(new Set(all.map((c) => c.countryCode)).size).toBe(242);
  });
});

describe("getCountriesByCallingCode", () => {
  it("lists every country for a shared code, primary first", () => {
    expect(getCountriesByCallingCode("+44").map((c) => c.countryCode)).toEqual([
      "GB",
      "GG",
      "IM",
      "JE",
    ]);
    expect(getCountriesByCallingCode(1)).toHaveLength(25);
    expect(getCountriesByCallingCode("1")[0]?.countryCode).toBe("US");
  });

  it("returns [] for unknown or invalid codes", () => {
    expect(getCountriesByCallingCode("999")).toEqual([]);
    expect(getCountriesByCallingCode("abc")).toEqual([]);
  });
});

describe("searchCountries", () => {
  it("matches ISO2, ISO3, calling code and name (case/diacritic-insensitive)", () => {
    expect(searchCountries("gb")[0]?.countryCode).toBe("GB");
    expect(searchCountries("IND")[0]?.countryCode).toBe("IN");
    expect(searchCountries("+44").map((c) => c.countryCode)).toEqual(["GB", "GG", "IM", "JE"]);
    expect(searchCountries("united").map((c) => c.countryCode)).toEqual(
      expect.arrayContaining(["US", "GB", "AE"]),
    );
    expect(searchCountries("aland")[0]?.countryCode).toBe("AX");
  });

  it("returns [] for empty or unmatched queries", () => {
    expect(searchCountries("")).toEqual([]);
    expect(searchCountries("zzzz")).toEqual([]);
  });
});

describe("getFlagEmoji", () => {
  it("derives the flag from an ISO alpha-2 code", () => {
    expect(getFlagEmoji("in")).toBe("🇮🇳");
    expect(getFlagEmoji("GB")).toBe("🇬🇧");
    expect(getFlagEmoji("IND")).toBe("");
  });
});
