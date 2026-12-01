import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { AccountPage, useUtugiSelections } from "@/components/utugi";
import { parseOnboardingSearch } from "@/lib/utugi-search";

export const Route = createFileRoute("/choose-account")({
  validateSearch: parseOnboardingSearch,
  head: () => ({
    meta: [
      { title: "Utugi | Choose your care space" },
      { name: "description", content: "Choose whether you are arranging homecare for yourself or coordinating care for family." },
      { property: "og:title", content: "Utugi | Choose your care space" },
      { property: "og:description", content: "Choose whether you are arranging homecare for yourself or coordinating care for family." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChooseAccountRoute,
});

function ChooseAccountRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const selections = useUtugiSelections();
  const service = search.service ?? selections.service;
  const account = search.account ?? selections.account;

  useEffect(() => {
    if (selections.hydrated && !service) {
      void navigate({ to: "/" });
    }
  }, [navigate, selections.hydrated, service]);

  const onAccountSelect = (nextAccount: "personal" | "family") => {
    selections.chooseAccount(nextAccount);
    void navigate({
      to: "/auth",
      search: {
        ...(service ? { service } : {}),
        account: nextAccount,
        mode: "sign-in",
      },
    });
  };

  return (
    <AccountPage
      service={service ?? null}
      selectedAccount={account ?? null}
      onBack={() => void navigate({ to: "/" })}
      onAccountSelect={onAccountSelect}
    />
  );
}