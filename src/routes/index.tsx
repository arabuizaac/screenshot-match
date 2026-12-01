import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/utugi";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Utugi | Homecare needs, under one roof" },
      { name: "description", content: "Find homecare support for yourself or your family, from nurses and caregivers to essential hospital equipment." },
      { property: "og:title", content: "Utugi | Homecare needs, under one roof" },
      { property: "og:description", content: "Find homecare support for yourself or your family, from nurses and caregivers to essential hospital equipment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});
