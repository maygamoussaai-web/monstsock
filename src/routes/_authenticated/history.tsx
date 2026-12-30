import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useLedger } from "@/lib/queries";
import { formatDate, formatMoney, formatQty, UNIT_LABEL } from "@/lib/format";
import { History, Flame, ShoppingBag, Package2, AlertTriangle, ShieldCheck } from "lucide-react";
import { stagger } from "@/components/motion";

export const Route = createFileRoute("/_authenticated/history")({ component: HistoryPage });

type LedgerRow = ReturnType<typeof useLedger> extends { data?: (infer R)[] | undefined } ? R : any;

type Group = {
  key: string;
  kind: "batch" | "sale" | "purchase" | "loss" | "adjustment";
  createdAt: string;
  entries: LedgerRow[];
};

const KIND_META = {
  batch: { label: "Fournée", icon: Flame, tone: "text-primary" },
  sale: { label: "Vente", icon: ShoppingBag, tone: "text-accent" },
  purchase: { label: "Réapprovisionnement", icon: Package2, tone: "text-accent" },
  loss: { label: "Perte", icon: AlertTriangle, tone: "text-destructive" },
  adjustment: { label: "Ajustement", icon: ShieldCheck, tone: "text-muted-foreground" },
} as const;

const PERIODS = [
  { key: "all", label: "Tout" },
  { key: "today", label: "Aujourd'hui" },
  { key: "week", label: "Cette semaine" },
  { key: "month", label: "Ce mois" },
] as const;

function HistoryPage() {
  const ledgerQuery = useLedger(300);
  const ledger = ledgerQuery.data ?? [];
  const [kind, setKind] = useState<string>("all");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["key"]>("all");
  const [q, setQ] = useState("");

  const groups = useMemo<Group[]>(() => {
    const since = (() => {
      const now = new Date();
      if (period === "today") return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (period === "week") { const d = new Date(now); d.setDate(d.getDate() - 7); return d.getTime(); }
      if (period === "month") { const d = new Date(now); d.setMonth(d.getMonth() - 1); return d.getTime(); }
      return 0;
    })();

    const byBatch = new Map<string, Group>();
    const byRef = new Map<string, Group>();
    const list: Group[] = [];
    const filtered = (ledger as LedgerRow[]).filter((l) => new Date(l.created_at).getTime() >= since);

    for (const l of filtered) {
      if (l.kind === "sale") {
        const g: Group = { key: l.id, kind: "sale", createdAt: l.created_at, entries: [l] };
        list.push(g);
        byRef.set(l.id, g);
      }
    }

    for (const l of filtered) {
      const k = l.kind;
      if (k === "batch_consume" || k === "batch_produce") {
        const key = `batch:${l.ref_id ?? l.id}`;
        let g = byBatch.get(key);
        if (!g) {
          g = { key, kind: "batch", createdAt: l.created_at, entries: [] };
          byBatch.set(key, g);
          list.push(g);
        }
        g.entries.push(l);
        if (l.created_at < g.createdAt) g.createdAt = l.created_at;
      } else if (k === "loss") {
        const parent = l.ref_id ? byRef.get(l.ref_id) : undefined;
        if (parent) {
          parent.entries.push(l);
        } else {
          list.push({ key: l.id, kind: "loss", createdAt: l.created_at, entries: [l] });
        }
      } else if (k === "purchase" || k === "adjustment") {
        list.push({ key: l.id, kind: k, createdAt: l.created_at, entries: [l] });
      }
    }

    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return list.filter((g) => {
      if (kind !== "all" && g.kind !== kind) return false;
      if (q) {
        const hay = g.entries
          .map((e) => `${e.raw_materials?.name ?? ""} ${e.products?.name ?? ""} ${e.note ?? ""}`)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [ledger, kind, q, period]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-[var(--gradient-warm)] px-5 py-7 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, oklch(0.62 0.11 55 / 0.26), transparent 70%)" }}
        />
        <div className="relative flex items-start gap-4">
          <div className="icon-medallion h-12 w-12 shrink-0">
            <History className="h-5 w-5" />
          </div>
          <div>
            <p className="text-caption uppercase tracking-[0.28em] text-accent">Historique</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl">Journal des mouvements</h1>
            <p className="mt-2 text-sm text-muted-foreground">Chaque entrée est immuable et horodatée — traçabilité totale.</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex rounded-full border border-border bg-card p-1 overflow-x-auto shadow-[var(--shadow-soft)]">
            {(["all", "batch", "sale", "purchase", "loss"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap rounded-full transition-colors ${kind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {k === "all" ? "Tout" : KIND_META[k as keyof typeof KIND_META].label}
              </button>
            ))}
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher mot-clé, produit, matière…"
            className="rounded-full border border-input bg-card px-4 py-2 text-sm outline-none focus:border-accent max-w-xs flex-1"
          />
        </div>
        <div className="flex rounded-full border border-border bg-card p-1 w-fit overflow-x-auto">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3 py-1.5 text-xs whitespace-nowrap rounded-full transition-colors ${period === p.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {(ledgerQuery.isPending || (ledgerQuery.isFetching && ledger.length === 0)) && (
        <div className="card-elegant p-8 text-center text-sm text-muted-foreground" role="status">
          Chargement de l’historique…
        </div>
      )}
      {ledgerQuery.isError && ledger.length === 0 && (
        <div className="card-elegant p-8 text-center text-sm text-destructive" role="alert">
          Impossible de charger l’historique. Vérifiez la connexion puis rechargez la page.
        </div>
      )}
      {!ledgerQuery.isPending && !ledgerQuery.isFetching && !ledgerQuery.isError && groups.length === 0 && (
        <div className="card-elegant p-10 text-center text-sm text-muted-foreground">
          <History className="mx-auto mb-2 h-6 w-6 opacity-40" />
          Aucun mouvement pour ces filtres.
        </div>
      )}

      <div className="grid gap-3">
        {groups.map((g, i) => (
          <GroupCard key={g.key} group={g} index={i} />
        ))}
      </div>
    </div>
  );
}

function GroupCard({ group, index }: { group: Group; index: number }) {
  const meta = KIND_META[group.kind];
  const Icon = meta.icon;
  const dt = new Date(group.createdAt);
  const time = dt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="card-elegant card-elegant-hover animate-fade-up p-4" style={stagger(index, 30)}>
      <div className="flex items-start gap-3">
        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/12 ${meta.tone}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-bold text-sm">{meta.label}</p>
            <p className="text-xs text-muted-foreground shrink-0 stat-figure">
              {formatDate(dt)} · {time}
            </p>
          </div>
          <div className="mt-2 space-y-0.5 text-xs sm:text-sm">
            {group.kind === "batch" && <BatchLines entries={group.entries} />}
            {group.kind === "sale" && <SaleLines entries={group.entries} />}
            {group.kind === "purchase" && <PurchaseLines entries={group.entries} />}
            {group.kind === "loss" && <LossLines entries={group.entries} />}
            {group.kind === "adjustment" && <PlainLines entries={group.entries} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function line(sign: "+" | "-", qty: number, unit: string | undefined, name: string) {
  const u = unit ? UNIT_LABEL[unit] ?? unit : "";
  return `${sign}${formatQty(qty, u)} ${name}`.trim();
}

function BatchLines({ entries }: { entries: LedgerRow[] }) {
  const consumed = entries.filter((e) => e.kind === "batch_consume");
  const produced = entries.filter((e) => e.kind === "batch_produce");
  const matValue = consumed.reduce((s, e) => s + e.delta_value, 0);
  const prodValue = produced.reduce((s, e) => s + e.delta_value, 0);
  return (
    <>
      {consumed.map((e) => (
        <p key={e.id}>• {line("-", Math.abs(e.delta_quantity), e.raw_materials?.unit, e.raw_materials?.name ?? "—")}</p>
      ))}
      {produced.map((e) => (
        <p key={e.id}>• {line("+", Math.abs(e.delta_quantity), e.products?.unit, e.products?.name ?? "—")}</p>
      ))}
      {consumed.length > 0 && (
        <p className="text-muted-foreground stat-figure">
          Valeur matières premières : <span className="text-destructive">{formatMoney(matValue)}</span>
        </p>
      )}
      {produced.length > 0 && (
        <p className="text-muted-foreground stat-figure">
          Valeur produits finis : <span className="text-accent">+{formatMoney(prodValue)}</span>
        </p>
      )}
    </>
  );
}

function SaleLines({ entries }: { entries: LedgerRow[] }) {
  const sale = entries.find((e) => e.kind === "sale") ?? entries[0];
  const linkedLoss = entries.find((e) => e.kind === "loss");
  const name = sale.products?.name ?? "—";
  const unit = sale.products?.unit;

  return (
    <>
      <p>• {line("-", Math.abs(sale.delta_quantity), unit, name)}</p>
      <p className="text-muted-foreground stat-figure">
        Chiffre d'affaires : <span className="text-accent">+{formatMoney(sale.delta_value)}</span>
      </p>
      {sale.note && sale.note !== "Vente" && (
        <p className="text-muted-foreground">{sale.note.replace(/^Vente\s*·\s*/, "")}</p>
      )}
      {linkedLoss && (
        <p className="text-muted-foreground stat-figure">
          dont perte (invendus jetés) : <span className="text-destructive">{formatMoney(-Math.abs(linkedLoss.delta_value))}</span>
        </p>
      )}
    </>
  );
}

function PurchaseLines({ entries }: { entries: LedgerRow[] }) {
  const e = entries[0];
  return (
    <>
      <p>• {line("+", Math.abs(e.delta_quantity), e.raw_materials?.unit, e.raw_materials?.name ?? "—")}</p>
      <p className="text-muted-foreground stat-figure">
        Achats : <span className="text-accent">+{formatMoney(e.delta_value)}</span>
      </p>
    </>
  );
}

function LossLines({ entries }: { entries: LedgerRow[] }) {
  const e = entries[0];
  const name = e.products?.name ?? e.raw_materials?.name ?? "—";
  const unit = e.products?.unit ?? e.raw_materials?.unit;
  return (
    <>
      <p>• {line("-", Math.abs(e.delta_quantity), unit, name)}</p>
      <p className="text-muted-foreground stat-figure">
        Pertes : <span className="text-destructive">{formatMoney(-Math.abs(e.delta_value))}</span>
      </p>
    </>
  );
}

function PlainLines({ entries }: { entries: LedgerRow[] }) {
  return (
    <>
      {entries.map((e) => (
        <p key={e.id}>• {e.note || "—"}</p>
      ))}
    </>
  );
}
