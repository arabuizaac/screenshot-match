import { describe, expect, it } from "vitest";

import { buildSignupProfileMetadata, normalizeKenyanPhone } from "@/lib/utugi-profile";

describe("Utugi profile details", () => {
  it("keeps the full name and either personal or family account type", () => {
    expect(buildSignupProfileMetadata(" Amina Wanjiku ", "personal")).toEqual({
      full_name: "Amina Wanjiku",
      account_type: "personal",
    });
    expect(buildSignupProfileMetadata("Amina Wanjiku", "family")).toEqual({
      full_name: "Amina Wanjiku",
      account_type: "family",
    });
  });

  it("normalizes Kenyan phone numbers to the +254 format", () => {
    expect(normalizeKenyanPhone("0712345678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("+254 712 345 678")).toBe("+254712345678");
    expect(normalizeKenyanPhone("07123")).toBeNull();
  });
});