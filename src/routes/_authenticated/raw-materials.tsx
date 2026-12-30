import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  useBakery,
  useRawMaterials,
  useCreateRawMaterial,
  useUpdateRawMaterial,
  useDeleteRawMaterial,
  useCreatePurchase,
  useAllRawMaterialUnits,
  useRawMaterialUnits,
  useCreateRawMaterialUnit,
  useUpdateRawMaterialUnit,
  useDeleteRawMaterialUnit,
  type RawMaterial,
  type CustomUnit,
} from "@/lib/queries";
import { formatMoney, formatQty, MATERIAL_UNITS, UNIT_LABEL } from "@/lib/format";
import { toClassicQuantity, formatStockDisplay } from "@/lib/units";
import { Plus, Search, Package2, Trash2, PackagePlus, Pencil, Ruler, X, Wheat } from "lucide-react";
import { EmptyState, Badge } from "@/components/Loader";
import { stagger } from "@/components/motion";
import { Modal, Field, inputCls } from "@/components/Modal";

// Re-exports pour compatibilité avec anciens imports (au cas où)
export { Modal, Field, inputCls } from "@/components/Modal";

export const Route = createFileRoute("/_authenticated/raw-materials")({
  component: RawMaterialsPage,
});

function RawMaterialsPage() {
  const { data: bakery } = useBakery();
  const materialsQuery = useRawMaterials();
  const materials = materialsQuery.data ?? [];
  const { data: allUnits = [] } = useAllRawMaterialUnits(bakery?.id);
  const [q, setQ] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [restockFor, setRestockFor] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<string | null>(null);

  const create = useCreateRawMaterial();
  const purchase = useCreatePurchase();

  const unitsByMaterial = useMemo(() => {
    const map: Record<string, CustomUnit[]> = {};
    for (const u of allUnits) {
      (map[u.raw_material_id] ??= []).push(u);
    }
    return map;
  }, [allUnits]);

  function displayUnitFor(m: RawMaterial): CustomUnit | null {
    if (!m.display_unit_id) return null;
    return (unitsByMaterial[m.id] ?? []).find((u) => u.id === m.display_unit_id) ?? null;
  }

  const filtered = useMemo(
    () =>
      materials.filter((m) => {
        if (q && !m.name.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [materials, q]
  );

  const totalValue = materials.reduce((s, m) => s + m.stock * m.avg_cost, 0);
  const lowCount = materials.filter((m) => m.stock <= m.low_stock_threshold).length;

  const restockMat = materials.find((m) => m.id === restockFor);
  const detailMat = materials.find((m) => m.id === detailFor);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-[var(--gradient-warm)] px-5 py-7 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, oklch(0.62 0.11 55 / 0.26), transparent 70%)" }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="icon-medallion h-12 w-12 shrink-0">
              <Wheat className="h-5 w-5" />
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.28em] text-accent">Matières premières</p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl">Farine, sucre, levure…</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>Valeur totale du stock <strong className="stat-figure text-foreground">{formatMoney(totalValue)}</strong></span>
                {lowCount > 0 && <Badge tone="warning">{lowCount} en alerte</Badge>}
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="btn-press btn-shimmer inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground shadow-[var(--shadow-soft)]"
          >
            <Plus className="h-4 w-4" /> Nouvelle matière
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher…"
            className="w-full rounded-full border border-input bg-card pl-9 pr-4 py-2 text-sm outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>


      <div className="card-elegant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Matière</th>
                <th className="text-right px-4 py-3">Stock</th>
                <th className="text-right px-4 py-3 hidden sm:table-cell">Seuil</th>
                <th className="text-right px-4 py-3 hidden md:table-cell">Prix d'achat</th>
                <th className="text-right px-4 py-3">Coût moyen</th>
                <th className="text-right px-4 py-3">Valeur</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(materialsQuery.isPending || (materialsQuery.isFetching && materials.length === 0)) && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground" role="status">
                    Chargement des matières…
                  </td>
                </tr>
              )}
              {materialsQuery.isError && materials.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-destructive" role="alert">
                    Impossible de charger les matières. Vérifiez la connexion puis rechargez la page.
                  </td>
                </tr>
              )}
              {!materialsQuery.isPending && !materialsQuery.isFetching && !materialsQuery.isError && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4">
                    <EmptyState icon={Package2} title="Aucune matière" description="Commencez par ajouter une matière première à votre inventaire." />
                  </td>
                </tr>
              )}
              {filtered.map((m, idx) => {
                const low = m.stock <= m.low_stock_threshold;
                return (
                  <tr
                    key={m.id}
                    onClick={() => setDetailFor(m.id)}
                    style={stagger(idx, 35)}
                    className={`animate-fade-up cursor-pointer hover:bg-secondary/40 transition-colors ${low ? "bg-destructive/5" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium">{m.name}</p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <p className="text-xs text-muted-foreground">{UNIT_LABEL[m.unit]}</p>
                        {low && <Badge tone="warning">Stock bas</Badge>}
                      </div>
                    </td>
                    <td className={`px-4 py-3 text-right stat-figure ${low ? "text-destructive" : ""}`}>
                      {formatStockDisplay(m.stock, UNIT_LABEL[m.unit], displayUnitFor(m))}
                    </td>
                    <td className="px-4 py-3 text-right hidden sm:table-cell text-muted-foreground">
                      {formatQty(m.low_stock_threshold, UNIT_LABEL[m.unit])}
                    </td>
                    <td className="px-4 py-3 text-right hidden md:table-cell">
                      {formatMoney(m.purchase_price)}
                    </td>
                    <td className="px-4 py-3 text-right">{formatMoney(m.avg_cost)}</td>
                    <td className="px-4 py-3 text-right stat-figure font-medium">
                      {formatMoney(m.stock * m.avg_cost)}
                    </td>
                    <td className="px-2 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setRestockFor(m.id)}
                        className="rounded-lg p-2 transition-colors hover:bg-secondary active:scale-95"
                        title="Réapprovisionner"
                      >
                        <PackagePlus className="h-4 w-4 text-accent icon-pop" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showNew && bakery && (
        <Modal title="Nouvelle matière" onClose={() => setShowNew(false)}>
          <MaterialForm
            submitting={create.isPending}
            onSubmit={(v) =>
              create.mutate({ bakery_id: bakery.id, ...v }, { onSuccess: () => setShowNew(false) })
            }
          />
        </Modal>
      )}

      {restockMat && bakery && (
        <Modal title={`Réapprovisionner ${restockMat.name}`} onClose={() => setRestockFor(null)}>
          <RestockForm
            unit={UNIT_LABEL[restockMat.unit]}
            defaultPrice={restockMat.purchase_price}
            customUnits={unitsByMaterial[restockMat.id] ?? []}
            submitting={purchase.isPending}
            onSubmit={(v) =>
              purchase.mutate(
                { bakery_id: bakery.id, raw_material_id: restockMat.id, ...v },
                { onSuccess: () => setRestockFor(null) }
              )
            }
          />
        </Modal>
      )}

      {detailMat && (
        <MaterialDetail material={detailMat} onClose={() => setDetailFor(null)} />
      )}
    </div>
  );
}

function MaterialDetail({ material, onClose }: { material: RawMaterial; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const update = useUpdateRawMaterial();
  const del = useDeleteRawMaterial();
  const { data: units = [] } = useRawMaterialUnits(material.id);
  const [form, setForm] = useState({
    name: material.name,
    unit: material.unit,
    purchase_price: material.purchase_price,
    low_stock_threshold: material.low_stock_threshold,
    notes: material.notes ?? "",
    display_unit_id: material.display_unit_id ?? "",
  });

  const unitLabel = UNIT_LABEL[material.unit];
  const displayUnit = units.find((u) => u.id === material.display_unit_id) ?? null;

  function save() {
    update.mutate(
      {
        id: material.id,
        name: form.name,
        unit: form.unit,
        purchase_price: form.purchase_price,
        low_stock_threshold: form.low_stock_threshold,
        notes: form.notes || null,
        display_unit_id: (form.display_unit_id || null) as any,
      },
      { onSuccess: () => setEditing(false) }
    );
  }

  return (
    <Modal title={material.name} subtitle="Fiche matière" onClose={onClose}>
      {!editing ? (
        <div className="space-y-3 text-sm">
          <Row label="Unité" value={unitLabel} />
          <Row
            label="Stock actuel"
            value={<strong>{formatStockDisplay(material.stock, unitLabel, displayUnit)}</strong>}
          />
          <Row
            label="Seuil bas"
            value={formatQty(material.low_stock_threshold, unitLabel)}
          />
          <Row label="Prix d'achat" value={formatMoney(material.purchase_price)} />
          <Row label="Coût moyen" value={formatMoney(material.avg_cost)} />
          <Row
            label="Valeur du stock"
            value={<strong>{formatMoney(material.stock * material.avg_cost)}</strong>}
          />
          {material.notes && (
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Notes</p>
              <p className="rounded-xl bg-secondary/50 px-3 py-2 whitespace-pre-wrap">
                {material.notes}
              </p>
            </div>
          )}

          <CustomUnitsSection material={material} classicUnitLabel={unitLabel} units={units} />

          <p className="text-caption text-muted-foreground italic pt-2">
            Le stock évolue uniquement via réapprovisionnement ou consommation en fournée.
          </p>
          <div className="flex gap-2 pt-3">
            <button
              onClick={() => setEditing(true)}
              className="btn-press btn-shimmer flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm text-primary-foreground"
            >
              <Pencil className="h-4 w-4" /> Modifier
            </button>
            <button
              onClick={() => {
                if (confirm(`Archiver « ${material.name} » ? Elle disparaîtra de vos listes, mais reste conservée dans l'historique (fournées, achats passés).`)) {
                  del.mutate({ id: material.id, stock: material.stock }, { onSuccess: onClose });
                }
              }}
              title="Archiver"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-destructive/40 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Field label="Nom">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Unité">
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value as any })}
                className={inputCls}
              >
                {MATERIAL_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABEL[u]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prix d'achat (FCFA)">
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: +e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Seuil bas">
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: +e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Unité principale d'affichage" hint="Comment le stock est affiché dans l'app">
            <select
              value={form.display_unit_id}
              onChange={(e) => setForm({ ...form, display_unit_id: e.target.value })}
              className={inputCls}
            >
              <option value="">Unité classique ({unitLabel})</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} (= {u.factor} {unitLabel})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notes">
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputCls}
            />
          </Field>
          <p className="text-caption text-muted-foreground italic">
            Le stock n'est pas modifiable ici.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm"
            >
              Annuler
            </button>
            <button
              onClick={save}
              disabled={update.isPending}
              className="btn-press btn-shimmer flex-1 rounded-xl bg-primary py-2.5 text-sm text-primary-foreground disabled:opacity-50"
            >
              Enregistrer
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// Gestion des unités personnalisées d'une matière : liste, ajout, édition inline, suppression.
// Purement une couche d'interface — ne touche jamais au stock (toujours en unité classique).
function CustomUnitsSection({
  material,
  classicUnitLabel,
  units,
}: {
  material: RawMaterial;
  classicUnitLabel: string;
  units: CustomUnit[];
}) {
  const create = useCreateRawMaterialUnit();
  const update = useUpdateRawMaterialUnit();
  const del = useDeleteRawMaterialUnit();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div>
      <div className="flex items-center justify-between mb-2 pt-2">
        <p className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-1">
          <Ruler className="h-3.5 w-3.5" /> Unités personnalisées
        </p>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            <Plus className="h-3 w-3" /> Ajouter
          </button>
        )}
      </div>

      {units.length === 0 && !adding && (
        <p className="text-xs text-muted-foreground italic">
          Aucune unité personnalisée (ex : sac de 50 kg, carton, palette…).
        </p>
      )}

      <div className="space-y-2">
        {units.map((u) =>
          editingId === u.id ? (
            <CustomUnitForm
              key={u.id}
              classicUnitLabel={classicUnitLabel}
              initial={u}
              submitting={update.isPending}
              onCancel={() => setEditingId(null)}
              onSubmit={(v) => update.mutate({ id: u.id, ...v }, { onSuccess: () => setEditingId(null) })}
            />
          ) : (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-xl bg-secondary/50 px-3 py-2 text-sm"
            >
              <span>
                {u.name} <span className="text-muted-foreground">= {u.factor} {classicUnitLabel}</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setEditingId(u.id)}
                  className="rounded-lg p-1.5 hover:bg-secondary active:scale-95"
                  aria-label="Modifier"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Supprimer l'unité « ${u.name} » ?`)) del.mutate(u.id);
                  }}
                  className="rounded-lg p-1.5 hover:bg-secondary active:scale-95"
                  aria-label="Supprimer"
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </button>
              </div>
            </div>
          )
        )}

        {adding && (
          <CustomUnitForm
            classicUnitLabel={classicUnitLabel}
            submitting={create.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={(v) =>
              create.mutate(
                {
                  bakery_id: material.bakery_id,
                  raw_material_id: material.id,
                  ...v,
                  display_order: units.length,
                },
                { onSuccess: () => setAdding(false) }
              )
            }
          />
        )}
      </div>
    </div>
  );
}

function CustomUnitForm({
  classicUnitLabel,
  initial,
  submitting,
  onSubmit,
  onCancel,
}: {
  classicUnitLabel: string;
  initial?: CustomUnit;
  submitting: boolean;
  onSubmit: (v: { name: string; factor: number }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [factor, setFactor] = useState(initial?.factor ?? 0);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || factor <= 0) return;
        onSubmit({ name: name.trim(), factor });
      }}
      className="rounded-xl border border-border p-3 bg-background/40 space-y-2"
    >
      <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
        <div className="grid grid-cols-2 gap-2">
          <input
            autoFocus
            required
            placeholder="Ex : Sac de 50 kg"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
          />
          <div className="relative">
            <input
              type="number"
              required
              min={0.0001}
              step="0.0001"
              placeholder={`Équivaut à (${classicUnitLabel})`}
              value={factor || ""}
              onChange={(e) => setFactor(+e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg p-2 hover:bg-secondary active:scale-95"
          aria-label="Annuler"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <button
        disabled={submitting}
        className="btn-press w-full rounded-lg bg-primary py-2 text-xs text-primary-foreground disabled:opacity-60"
      >
        {initial ? "Enregistrer" : "Ajouter l'unité"}
      </button>
    </form>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-border/60 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function MaterialForm({ onSubmit, submitting }: { onSubmit: (v: any) => void; submitting: boolean }) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<(typeof MATERIAL_UNITS)[number]>("kg");
  const [purchase_price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [low_stock_threshold, setThreshold] = useState(0);
  const [notes, setNotes] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (purchase_price <= 0) return;
        onSubmit({
          name,
          unit,
          purchase_price,
          stock,
          low_stock_threshold,
          notes: notes || null,
        });
      }}
      className="space-y-3"
    >
      <Field label="Nom">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputCls}
          placeholder="Farine T55"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Unité">
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as any)}
            className={inputCls}
          >
            {MATERIAL_UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABEL[u]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Prix d'achat unitaire (FCFA)">
          <input
            type="number"
            required
            min={0.01}
            step="0.01"
            value={purchase_price || ""}
            onChange={(e) => setPrice(+e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Stock initial">
          <input
            type="number"
            min={0}
            step="0.01"
            value={stock || ""}
            onChange={(e) => setStock(+e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Seuil bas">
          <input
            type="number"
            min={0}
            step="0.01"
            value={low_stock_threshold || ""}
            onChange={(e) => setThreshold(+e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={inputCls}
          rows={2}
        />
      </Field>
      <button
        disabled={submitting}
        className="btn-press btn-shimmer w-full rounded-xl bg-primary py-3 text-sm text-primary-foreground disabled:opacity-60"
      >
        Enregistrer
      </button>
    </form>
  );
}

function RestockForm({
  onSubmit,
  submitting,
  defaultPrice,
  unit,
  customUnits,
}: {
  onSubmit: (v: any) => void;
  submitting: boolean;
  defaultPrice: number;
  unit: string;
  customUnits: CustomUnit[];
}) {
  const [quantity, setQ] = useState(0);
  const [unit_price, setP] = useState(defaultPrice);
  const [unitId, setUnitId] = useState<string>("");
  const [supplier, setS] = useState("");
  const [notes, setN] = useState("");

  const selectedUnit = customUnits.find((u) => u.id === unitId) ?? null;
  const qtyLabel = selectedUnit ? selectedUnit.name : unit;
  const priceLabel = selectedUnit ? `Prix par ${selectedUnit.name}` : "Prix unitaire (FCFA)";
  const classicQty = toClassicQuantity(quantity, unitId || null, customUnits);
  const classicUnitPrice = selectedUnit && selectedUnit.factor > 0 ? unit_price / selectedUnit.factor : unit_price;

  function changeUnit(nextId: string) {
    const next = customUnits.find((u) => u.id === nextId) ?? null;
    setUnitId(nextId);
    const factor = next && next.factor > 0 ? next.factor : 1;
    setP(Math.round(defaultPrice * factor * 100) / 100);
  }


  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (quantity <= 0 || unit_price <= 0) return;
        onSubmit({
          quantity: classicQty,
          unit_price: classicUnitPrice,
          supplier: supplier || null,
          notes: notes || null,
        });
      }}
      className="space-y-3"
    >
      {customUnits.length > 0 && (
        <Field label="Unité de saisie">
          <select value={unitId} onChange={(e) => changeUnit(e.target.value)} className={inputCls}>
            <option value="">Unité classique ({unit})</option>
            {customUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} (= {u.factor} {unit})
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Quantité (${qtyLabel})`}>
          <input
            type="number"
            required
            min={0.01}
            step="0.01"
            value={quantity || ""}
            onChange={(e) => setQ(+e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={priceLabel}>
          <input
            type="number"
            required
            min={0.01}
            step="0.01"
            value={unit_price || ""}
            onChange={(e) => setP(+e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="rounded-xl bg-secondary/60 px-4 py-3 text-sm space-y-1">
        <div>Total : <strong className="stat-figure">{formatMoney(classicQty * classicUnitPrice)}</strong></div>
        {selectedUnit && (
          <div className="text-xs text-muted-foreground">
            Soit {formatQty(classicQty, unit)} au stock · {formatMoney(classicUnitPrice)} / {unit}
          </div>
        )}
      </div>

      <Field label="Fournisseur">
        <input value={supplier} onChange={(e) => setS(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setN(e.target.value)}
          className={inputCls}
          rows={2}
        />
      </Field>
      <button
        disabled={submitting}
        className="btn-press btn-shimmer w-full rounded-xl bg-primary py-3 text-sm text-primary-foreground disabled:opacity-60"
      >
        Enregistrer le réapprovisionnement
      </button>
    </form>
  );
}
