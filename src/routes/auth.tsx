import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { AuthPage, useUtugiSelections } from "@/components/utugi";
import { parseOnboardingSearch } from "@/lib/utugi-search";

export const Route = createFileRoute("/auth")({
  validateSearch: parseOnboardingSearch,
  head: () => ({
    meta: [
      { title: "Utugi | Sign in or create an account" },
      { name: "description", content: "Sign in or create a Utugi account to continue arranging care for yourself or your family." },
      { property: "og:title", content: "Utugi | Sign in or create an account" },
      { property: "og:description", content: "Sign in or create a Utugi account to continue arranging care for yourself or your family." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthRoute,
});

function AuthRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const selections = useUtugiSelections();
  const service = search.service ?? selections.service;
  const account = search.account ?? selections.account;

  const onBack = () => {
    if (service) {
      void navigate({
        to: "/choose-account",
        search: { service, ...(account ? { account } : {}) },
      });
      return;
    }
    void navigate({ to: "/" });
  };

  return (
    <AuthPage
      service={service ?? null}
      account={account ?? null}
      initialMode={search.mode ?? "sign-in"}
      onBack={onBack}
    />
  );
}