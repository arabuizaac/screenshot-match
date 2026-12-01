export type ServiceId = "care" | "equipment";
export type AccountId = "personal" | "family";
export type AuthMode = "sign-in" | "create-account";

export interface OnboardingSearch {
  service?: ServiceId;
  account?: AccountId;
  mode?: AuthMode;
}

export function parseOnboardingSearch(search: Record<string, unknown>): OnboardingSearch {
  const service = search["service"];
  const account = search["account"];
  const mode = search["mode"];

  return {
    ...(service === "care" || service === "equipment" ? { service } : {}),
    ...(account === "personal" || account === "family" ? { account } : {}),
    ...(mode === "sign-in" || mode === "create-account" ? { mode } : {}),
  };
}