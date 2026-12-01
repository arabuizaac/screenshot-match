import type { AccountId } from "@/lib/utugi-search";

export function buildSignupProfileMetadata(fullName: string, accountType: AccountId) {
  return {
    full_name: fullName.trim(),
    account_type: accountType,
  };
}

export function normalizeKenyanPhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  const localNumber = digits.startsWith("254")
    ? digits.slice(3)
    : digits.startsWith("0")
      ? digits.slice(1)
      : digits;

  return localNumber.length === 9 ? `+254${localNumber}` : null;
}