"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Trash2, Check, X, Clock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  createCategory,
  renameCategory,
  deleteCategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} from "./actions";

export interface ServiceItem {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  duration_mins: number;
  is_active: boolean;
  sort_order: number;
}

export interface Category {
  id: string;
  name: string;
  sort_order: number;
}

interface Props {
  initialCategories: Category[];
  initialServices: ServiceItem[];
}

export default function ServiceMenuClient({
  initialCategories,
  initialServices,
}: Props) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDeleting] = useTransition();

  // Inline states
  const [addingCat, setAddingCat] = useState(false);
  const [catDraft, setCatDraft] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [addingServiceIn, setAddingServiceIn] = useState<string | null>(null);
  const [svcDraft, setSvcDraft] = useState({ name: "", price: "", dur: "60" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ name: "", price: "", dur: "60" });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteKind, setConfirmDeleteKind] = useState<"cat" | "svc" | null>(null);

  const flatServices = useMemo(() => services.filter((s) => !s.category_id), [services]);
  const servicesByCat = useMemo(() => {
    const m = new Map<string, ServiceItem[]>();
    for (const c of categories) m.set(c.id, []);
    for (const s of services) {
      if (s.category_id && m.has(s.category_id)) m.get(s.category_id)!.push(s);
    }
    return m;
  }, [categories, services]);

  function run(fn: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  function clearConfirm() {
    setConfirmDeleteId(null);
    setConfirmDeleteKind(null);
  }

  // ── Category ──
  function commitCat() {
    const name = catDraft.trim();
    if (!name) { setAddingCat(false); setCatDraft(""); return; }
    run(async () => {
      const r = await createCategory(name);
      if (r.error) { setError(r.error); return; }
      if (r.id) setCategories((cs) => [...cs, { id: r.id!, name, sort_order: cs.length }]);
      setAddingCat(false);
      setCatDraft("");
    });
  }

  function commitRename(id: string) {
    const name = renameDraft.trim();
    if (!name) { setRenamingId(null); return; }
    run(async () => {
      const r = await renameCategory(id, name);
      if (r.error) { setError(r.error); return; }
      setCategories((cs) => cs.map((c) => (c.id === id ? { ...c, name } : c)));
      setRenamingId(null);
    });
  }

  function doDeleteCat(id: string) {
    setError(null);
    startDeleting(async () => {
      try {
        const r = await deleteCategory(id);
        if (r.error) { setError(r.error); return; }
        setCategories((cs) => cs.filter((c) => c.id !== id));
        setServices((ss) => ss.filter((s) => s.category_id !== id));
        setAddingServiceIn(null);
        setEditingId(null);
        clearConfirm();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  // ── Service ──
  function commitService(catId: string | null) {
    const name = svcDraft.name.trim();
    const price = Number(svcDraft.price);
    const dur = Number(svcDraft.dur);
    if (!name) { setError("Give it a name."); return; }
    if (!price || price < 1 || price > 9999) { setError("Price must be between $1 and $9,999."); return; }
    if (!dur || dur < 5 || dur > 480) { setError("Duration must be between 5 and 480 minutes."); return; }
    run(async () => {
      const r = await createSubcategory({ categoryId: catId, name, price, durationMins: dur });
      if (r.error) { setError(r.error); return; }
      if (r.id) setServices((ss) => [...ss, { id: r.id!, category_id: catId, name, description: null, price, duration_mins: dur, is_active: true, sort_order: ss.length }]);
      setAddingServiceIn(null);
      setSvcDraft({ name: "", price: "", dur: "60" });
    });
  }

  function commitEdit(id: string) {
    const name = editDraft.name.trim();
    const price = Number(editDraft.price);
    const dur = Number(editDraft.dur);
    if (!name) { setError("Give it a name."); return; }
    if (!price || price < 1 || price > 9999) { setError("Price must be between $1 and $9,999."); return; }
    if (!dur || dur < 5 || dur > 480) { setError("Duration must be between 5 and 480 minutes."); return; }
    run(async () => {
      const r = await updateSubcategory(id, { name, price, durationMins: dur });
      if (r.error) { setError(r.error); return; }
      setServices((ss) => ss.map((s) => (s.id === id ? { ...s, name, price, duration_mins: dur } : s)));
      setEditingId(null);
    });
  }

  function doDeleteSvc(id: string) {
    setError(null);
    startDeleting(async () => {
      try {
        const r = await deleteSubcategory(id);
        if (r.error) { setError(r.error); return; }
        setServices((ss) => ss.filter((s) => s.id !== id));
        setEditingId(null);
        clearConfirm();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  function startEdit(svc: ServiceItem) {
    clearConfirm();
    setAddingServiceIn(null);
    setRenamingId(null);
    setEditingId(svc.id);
    setEditDraft({ name: svc.name, price: String(svc.price), dur: String(svc.duration_mins) });
  }

  const isEmpty = categories.length === 0 && services.length === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* ── Error banner ── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="text-xs font-semibold underline">Dismiss</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Empty state ── */}
      {isEmpty && !addingCat && addingServiceIn !== "__flat__" && (
        <div className="rounded-xl bg-white px-6 py-12 text-center shadow-sm">
          <p className="text-lg font-semibold text-gray-900">What do you offer?</p>
          <p className="mx-auto mt-1.5 max-w-xs text-sm text-gray-500">
            Add your first service to get started.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setAddingCat(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-5 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50"
            >
              <Plus className="h-4 w-4" /> Add category
            </button>
            <button
              type="button"
              onClick={() => { setAddingServiceIn("__flat__"); setSvcDraft({ name: "", price: "", dur: "60" }); }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Add service
            </button>
          </div>
        </div>
      )}

      {/* ── Flat services (no category) ── */}
      <AnimatePresence>
        {(flatServices.length > 0 || addingServiceIn === "__flat__") && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <ul className="divide-y divide-gray-100">
              {flatServices.map((svc) =>
                editingId === svc.id ? (
                  <li key={svc.id} className="bg-gray-50 px-4 py-3">
                    <InlineForm draft={editDraft} onChange={setEditDraft} onSave={() => commitEdit(svc.id)} onCancel={() => setEditingId(null)} pending={pending} />
                  </li>
                ) : confirmDeleteId === svc.id ? (
                  <li key={svc.id} className="bg-gray-50 px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">Delete &quot;{svc.name}&quot;?</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={clearConfirm} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50">Cancel</button>
                      <button type="button" onClick={() => doDeleteSvc(svc.id)} disabled={deleting} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg bg-red-600 text-sm font-semibold text-white disabled:opacity-60 hover:opacity-90">{deleting ? "Deleting\u2026" : "Delete"}</button>
                    </div>
                  </li>
                ) : (
                  <li key={svc.id} className="flex items-center gap-3 px-4 py-3">
                    <button type="button" onClick={() => startEdit(svc)} aria-label={`Edit ${svc.name}`} className="min-w-0 flex-1 text-left">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900">{svc.name}</p>
                        <p className="shrink-0 text-sm font-medium text-gray-900">${fmtPrice(svc.price)}</p>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="h-3 w-3" />{svc.duration_mins} min
                      </p>
                    </button>
                    <button type="button" onClick={() => { setEditingId(null); setAddingServiceIn(null); setRenamingId(null); setConfirmDeleteId(svc.id); setConfirmDeleteKind("svc"); }} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )
              )}
              {addingServiceIn === "__flat__" && (
                <li className="bg-gray-50 px-4 py-3">
                  <InlineForm
                    draft={svcDraft}
                    onChange={setSvcDraft}
                    onSave={() => commitService(null)}
                    onCancel={() => { setAddingServiceIn(null); setSvcDraft({ name: "", price: "", dur: "60" }); }}
                    pending={pending}
                  />
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Categories ── */}
      {categories.map((cat) => {
        const rows = servicesByCat.get(cat.id) ?? [];
        const isRenaming = renamingId === cat.id;
        const isAddingSvc = addingServiceIn === cat.id;
        const isCatDeleting = confirmDeleteId === cat.id && confirmDeleteKind === "cat";

        return (
          <div key={cat.id} className="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md">
            {/* ── Category header ── */}
            <div className="flex min-h-[52px] items-center gap-2 bg-gray-50 px-4 rounded-t-xl">
              {isRenaming ? (
                <input
                  autoFocus
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") commitRename(cat.id); if (e.key === "Escape") setRenamingId(null); }}
                  onBlur={() => commitRename(cat.id)}
                  maxLength={40}
                  className="min-h-[40px] flex-1 rounded-lg border border-gray-900 bg-white px-2 text-base font-semibold text-gray-900 outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => { setRenamingId(cat.id); setRenameDraft(cat.name); }}
                  className="min-w-0 flex-1 text-left text-base font-semibold text-gray-900 transition-colors hover:text-gray-600"
                  title="Tap to rename"
                >
                  {cat.name}
                </button>
              )}
              <button
                type="button"
                onClick={() => { setAddingServiceIn(cat.id); setSvcDraft({ name: "", price: "", dur: "60" }); }}
                aria-label="Add service"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-900 transition-colors hover:bg-gray-200"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => { setEditingId(null); setAddingServiceIn(null); setRenamingId(null); setConfirmDeleteId(cat.id); setConfirmDeleteKind("cat"); }}
                aria-label="Delete category"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* ── Inline category delete confirmation ── */}
            <AnimatePresence>
              {isCatDeleting && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-gray-50 px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">Delete &quot;{cat.name}&quot;?</p>
                    <p className="mt-0.5 text-xs text-gray-500">This removes the category and all services inside it.</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={clearConfirm} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50">Cancel</button>
                      <button type="button" onClick={() => doDeleteCat(cat.id)} disabled={deleting} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg bg-red-600 text-sm font-semibold text-white disabled:opacity-60 hover:opacity-90">{deleting ? "Deleting\u2026" : "Delete"}</button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Services in category ── */}
            {(rows.length > 0 || isAddingSvc) && (
              <ul className="border-t border-gray-100 divide-y divide-gray-100">
                {rows.map((svc) =>
                  editingId === svc.id ? (
                    <li key={svc.id} className="bg-gray-50 px-4 py-3">
                      <InlineForm draft={editDraft} onChange={setEditDraft} onSave={() => commitEdit(svc.id)} onCancel={() => setEditingId(null)} pending={pending} />
                    </li>
                  ) : confirmDeleteId === svc.id ? (
                    <li key={svc.id} className="bg-gray-50 px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">Delete &quot;{svc.name}&quot;?</p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={clearConfirm} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50">Cancel</button>
                        <button type="button" onClick={() => doDeleteSvc(svc.id)} disabled={deleting} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg bg-red-600 text-sm font-semibold text-white disabled:opacity-60 hover:opacity-90">{deleting ? "Deleting\u2026" : "Delete"}</button>
                      </div>
                    </li>
                  ) : (
                    <li key={svc.id} className="flex items-center gap-3 px-4 py-3">
                      <button type="button" onClick={() => startEdit(svc)} aria-label={`Edit ${svc.name}`} className="min-w-0 flex-1 text-left">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900">{svc.name}</p>
                          <p className="shrink-0 text-sm font-medium text-gray-900">${fmtPrice(svc.price)}</p>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />{svc.duration_mins} min
                        </p>
                      </button>
                      <button type="button" onClick={() => { setEditingId(null); setAddingServiceIn(null); setRenamingId(null); setConfirmDeleteId(svc.id); setConfirmDeleteKind("svc"); }} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  )
                )}
                {isAddingSvc && (
                  <li className="bg-gray-50 px-4 py-3">
                    <InlineForm
                      draft={svcDraft}
                      onChange={setSvcDraft}
                      onSave={() => commitService(cat.id)}
                      onCancel={() => { setAddingServiceIn(null); setSvcDraft({ name: "", price: "", dur: "60" }); }}
                      pending={pending}
                    />
                  </li>
                )}
              </ul>
            )}
          </div>
        );
      })}

      {/* ── Bottom action buttons: category left, service right ── */}
      {!isEmpty && addingServiceIn === null && !addingCat && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setAddingCat(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 text-sm font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
          >
            <Plus className="h-4 w-4" /> Add category
          </button>
          <button
            type="button"
            onClick={() => { setAddingServiceIn("__flat__"); setSvcDraft({ name: "", price: "", dur: "60" }); }}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 text-sm font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
          >
            <Plus className="h-4 w-4" /> Add service
          </button>
        </div>
      )}

      {/* ── Add category inline ── */}
      <AnimatePresence>
        {addingCat && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 rounded-xl border border-gray-900 bg-white px-4 py-3"
          >
            <input
              autoFocus
              value={catDraft}
              onChange={(e) => setCatDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") commitCat(); if (e.key === "Escape") { setAddingCat(false); setCatDraft(""); } }}
              maxLength={40}
              placeholder="Category name"
              className="min-h-[44px] flex-1 rounded-lg border border-gray-200 bg-white px-3 text-base text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <button type="button" onClick={commitCat} disabled={pending} className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-gray-900 text-white transition-opacity disabled:opacity-60 hover:opacity-90">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => { setAddingCat(false); setCatDraft(""); }} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-50">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Inline form for add/edit ──
function InlineForm({
  draft,
  onChange,
  onSave,
  onCancel,
  pending,
}: {
  draft: { name: string; price: string; dur: string };
  onChange: (d: { name: string; price: string; dur: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  pending: boolean;
}) {
  return (
    <div className="space-y-2">
      <input
        autoFocus
        value={draft.name}
        onChange={(e) => onChange({ ...draft, name: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter") onSave(); if (e.key === "Escape") onCancel(); }}
        placeholder="Service name"
        maxLength={80}
        className="block min-h-[44px] w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      <div className="flex gap-2">
        <div className="flex flex-1 items-center rounded-lg border border-gray-200 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
          <span className="pl-3 text-sm text-gray-500">$</span>
          <input
            type="number" min={1} max={9999} step={1}
            value={draft.price}
            onChange={(e) => onChange({ ...draft, price: e.target.value })}
            placeholder="Price"
            inputMode="numeric"
            className="block min-h-[44px] w-full bg-transparent px-2 text-sm text-gray-900 outline-none"
          />
        </div>
        <div className="flex flex-1 items-center rounded-lg border border-gray-200 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
          <input
            type="number" min={5} max={480} step={5}
            value={draft.dur}
            onChange={(e) => onChange({ ...draft, dur: e.target.value })}
            inputMode="numeric"
            className="block min-h-[44px] w-full bg-transparent pl-3 text-sm text-gray-900 outline-none"
          />
          <span className="pr-3 text-xs text-gray-500">min</span>
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-gray-200 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50">
          Cancel
        </button>
        <button type="button" onClick={onSave} disabled={pending} className="inline-flex min-h-[44px] flex-[1.4] items-center justify-center rounded-lg bg-gray-900 text-sm font-semibold text-white transition-opacity disabled:opacity-60 hover:opacity-90">
          <Check className="mr-1 h-3.5 w-3.5" /> Save
        </button>
      </div>
    </div>
  );
}

function fmtPrice(p: number): string {
  return Number.isInteger(p) ? String(p) : p.toFixed(2);
}
