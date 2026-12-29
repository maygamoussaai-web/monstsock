import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Wheat, CheckCircle2, AlertTriangle, TrendingUp, Package, BarChart3 } from "lucide-react";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/guide/gestion-stock-boulangerie")({
  head: () => ({
    links: [{ rel: "canonical", href: absoluteUrl("/guide/gestion-stock-boulangerie") }],
    meta: [
      { title: "Gestion de stock en boulangerie : guide pratique — MonStock" },
      { name: "description", content: "Comment gérer efficacement le stock d'une boulangerie artisanale ? Matières premières, seuils d'alerte, coût moyen pondéré : tout ce qu'il faut savoir." },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Gestion de stock en boulangerie : guide pratique" },
      { property: "og:description", content: "Matières premières, seuils d'alerte, coût moyen : gérez le stock de votre boulangerie comme un professionnel." },
      { property: "og:url", content: absoluteUrl("/guide/gestion-stock-boulangerie") },
      { property: "og:site_name", content: "MonStock" },
      { property: "og:image", content: absoluteUrl("/og-image.png") },
      { property: "og:image:alt", content: "MonStock, gestion des stocks pour boulangeries" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Gestion de stock en boulangerie : guide pratique" },
      { name: "twitter:description", content: "Matières premières, seuils d'alerte et coût moyen : les bases d'un stock bien maîtrisé." },
      { name: "twitter:image", content: absoluteUrl("/og-image.png") },
    ],
  }),
  component: GuideGestionStock,
});

function GuideGestionStock() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Wheat className="h-4 w-4" />
            </span>
            <span className="font-display text-base">MonStock</span>
          </Link>
          <Link to="/auth" className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Essai gratuit <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": "Gestion de stock boulangerie : le guide complet 2026",
          "description": "Comment gérer efficacement le stock d'une boulangerie artisanale ?",
          "author": { "@type": "Organization", "name": "MonStock" },
          "publisher": { "@type": "Organization", "name": "MonStock", "url": absoluteUrl("/") },
          "url": absoluteUrl("/guide/gestion-stock-boulangerie"),
        }) }} />

        <p className="text-caption font-semibold uppercase tracking-[0.22em] text-accent">Guide pratique</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Gestion de stock en boulangerie : le guide complet</h1>
        <p className="mt-4 text-muted-foreground">Matières premières, seuils d'alerte, coût moyen pondéré : les bases pour ne plus perdre d'argent dans le fournil.</p>

        <div className="prose prose-neutral mt-12 max-w-none dark:prose-invert">
          <p>Une boulangerie qui ne suit pas son stock perd de l'argent sans le voir. Farine, beurre, levure, emballages : chaque matière a un coût, une rotation et un seuil critique.</p>
          <h2>1. Inventaire réel, pas approximatif</h2>
          <p>Commencez par un inventaire physique. Notez quantités et unités. Ensuite, enregistrez chaque entrée et chaque sortie liée aux recettes et fournées.</p>
          <h2>2. Seuils d'alerte</h2>
          <p>Définissez un seuil minimum par matière. Quand le stock passe en dessous, l'outil doit vous le signaler avant la rupture.</p>
          <h2>3. Coût moyen pondéré</h2>
          <p>Le prix d'achat change. Le coût moyen pondéré lisse ces variations et donne un coût matière réaliste pour vos marges.</p>
          <h2>4. Lier production et stock</h2>
          <p>Chaque fournée doit consommer les bonnes quantités de matières. Sinon, le stock et la marge divergent de la réalité.</p>
        </div>

        <div className="mt-12 rounded-2xl border border-accent/25 bg-accent/5 p-6">
          <p className="font-display text-xl">Passez à la pratique avec MonStock</p>
          <p className="mt-2 text-sm text-muted-foreground">Suivez stocks, fournées et marge dans un seul espace, même hors ligne.</p>
          <Link to="/auth" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Essayer 7 jours <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
