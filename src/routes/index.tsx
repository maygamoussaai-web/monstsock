import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { hasLocalSession } from "@/lib/auth-local";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Boxes,
  Calculator,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Wheat,
} from "lucide-react";
import { Reveal, AnimatedNumber } from "@/components/motion";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "canonical", href: absoluteUrl("/") }],
    meta: [
      { title: "MonStock — Pilotez la rentabilité de votre boulangerie" },
      {
        name: "description",
        content:
          "MonStock est l’outil de gestion conçu pour les boulangeries artisanales. Suivez vos stocks, fournées, ventes et marge brute — même sans connexion internet.",
      },
      { name: "robots", content: "index, follow" },
      { name: "keywords", content: "gestion boulangerie, logiciel boulangerie, stock boulangerie, marge boulangerie, gestion inventaire Mali, application boulangerie Afrique" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "MonStock" },
      { property: "og:title", content: "MonStock — Pilotez la rentabilité de votre boulangerie" },
      {
        property: "og:description",
        content: "Des chiffres clairs pour mieux acheter, mieux produire et protéger la marge de votre boulangerie.",
      },
      { property: "og:url", content: absoluteUrl("/") },
      { property: "og:image", content: absoluteUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "MonStock — tableau de bord financier pour boulangeries" },
      { property: "og:locale", content: "fr_FR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "MonStock — Pilotez la rentabilité de votre boulangerie" },
      { name: "twitter:description", content: "Stocks, fournées, ventes, marge brute : MonStock rend les chiffres de votre boulangerie lisibles et actionnables." },
      { name: "twitter:image", content: absoluteUrl("/og-image.png") },
    ],
  }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    if (hasLocalSession()) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});
