"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Plus, Search, Pencil, X } from "lucide-react";
import type { ServiceTag } from "@/lib/taxonomy/types";
import { createTag, updateTag, toggleTagActive } from "./actions";

interface Props {
  tags: ServiceTag[];
  assignmentCounts: Record<string, number>;
}

export default function TaxonomyClient({ tags: initialTags, assignmentCounts }: Props) {
  const [tags, setTags] = useState<ServiceTag[]>(initialTags);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.synonyms.some((s) => s.toLowerCase().includes(q)),
    );
  }, [tags, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tags, synonyms…"
            className="block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white pl-9 pr-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[#1a2332] px-3 text-[13px] font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          New tag
        </button>
      </div>

      {error && (
        <div className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <ul className="divide-y divide-[#F0F4F8] overflow-hidden rounded-[14px] border border-[#E3EBF2] bg-white">
        {filtered.map((tag) =>
          editingId === tag.id ? (
            <EditRow
              key={tag.id}
              tag={tag}
              pending={pending}
              onCancel={() => setEditingId(null)}
              onSave={(updated) =>
                startTransition(async () => {
                  const fd = new FormData();
                  fd.set("id", tag.id);
                  fd.set("label", updated.label);
                  fd.set("synonyms", updated.synonyms.join(", "));
                  fd.set("sort_order", String(updated.sort_order));
                  const result = await updateTag(fd);
                  if (result && "error" in result && result.error) {
                    setError(result.error);
                    return;
                  }
                  setTags((ts) =>
                    ts.map((t) =>
                      t.id === tag.id
                        ? { ...t, ...updated }
                        : t,
                    ),
                  );
                  setEditingId(null);
                  setError(null);
                })
              }
            />
          ) : (
            <DisplayRow
              key={tag.id}
              tag={tag}
              count={assignmentCounts[tag.id] ?? 0}
              pending={pending}
              onEdit={() => setEditingId(tag.id)}
              onToggle={(active) =>
                startTransition(async () => {
                  const result = await toggleTagActive(tag.id, active);
                  if (result && "error" in result && result.error) {
                    setError(result.error);
                    return;
                  }
                  setTags((ts) => ts.map((t) => (t.id === tag.id ? { ...t, active } : t)));
                })
              }
            />
          ),
        )}
        {filtered.length === 0 && (
          <li className="px-4 py-8 text-center text-[13px] text-[#6B7280]">
            No tags match “{query}”.
          </li>
        )}
      </ul>

      {showCreate && (
        <CreateTagModal
          onClose={() => setShowCreate(false)}
          onCreated={(newTag) => {
            setTags((ts) => [...ts, newTag]);
            setShowCreate(false);
          }}
          pending={pending}
          startTransition={startTransition}
          setError={setError}
        />
      )}
    </div>
  );
}

function DisplayRow({
  tag,
  count,
  pending,
  onEdit,
  onToggle,
}: {
  tag: ServiceTag;
  count: number;
  pending: boolean;
  onEdit: () => void;
  onToggle: (active: boolean) => void;
}) {
  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[15px] font-medium text-[#1a2332]">{tag.label}</span>
          <code className="rounded-full bg-[#F4F8FB] px-2 py-0.5 font-mono text-[11px] text-[#6B7280]">
            {tag.slug}
          </code>
          <span className="rounded-full bg-[#F4F8FB] px-2 py-0.5 text-[11px] uppercase tracking-wide text-[#6B7280]">
            {tag.vertical}
          </span>
          {!tag.active && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
              inactive
            </span>
          )}
          <span className="text-[11px] text-[#9CA3AF]">
            {count} service{count === 1 ? "" : "s"}
          </span>
        </div>
        {tag.synonyms.length > 0 && (
          <p className="mt-1 text-[12px] text-[#6B7280]">
            Synonyms: {tag.synonyms.join(", ")}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onToggle(!tag.active)}
          disabled={pending}
          className="inline-flex min-h-[36px] items-center rounded-[8px] border border-[#E3EBF2] px-3 text-[12px] font-medium text-[#1a2332] hover:border-[#1a2332] disabled:opacity-60"
        >
          {tag.active ? "Deactivate" : "Activate"}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#6B7280] hover:bg-[#F4F8FB] hover:text-[#1a2332]"
          aria-label="Edit"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

function EditRow({
  tag,
  pending,
  onCancel,
  onSave,
}: {
  tag: ServiceTag;
  pending: boolean;
  onCancel: () => void;
  onSave: (updated: { label: string; synonyms: string[]; sort_order: number }) => void;
}) {
  const [label, setLabel] = useState(tag.label);
  const [synonyms, setSynonyms] = useState(tag.synonyms.join(", "));
  const [sortOrder, setSortOrder] = useState(String(tag.sort_order));

  return (
    <li className="space-y-3 bg-[#F9FBFD] px-4 py-4">
      <div className="grid gap-3 sm:grid-cols-[2fr,1fr]">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="min-h-[44px] rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
        />
        <input
          type="number"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          placeholder="Sort"
          className="min-h-[44px] rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
        />
      </div>
      <input
        type="text"
        value={synonyms}
        onChange={(e) => setSynonyms(e.target.value)}
        placeholder="Synonyms, comma separated"
        className="block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onSave({
              label,
              synonyms: synonyms.split(",").map((s) => s.trim()).filter(Boolean),
              sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
            })
          }
          disabled={pending}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#1a2332] px-4 text-[13px] font-medium text-white disabled:opacity-60"
        >
          <Check className="h-3.5 w-3.5" />
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#E3EBF2] px-4 text-[13px] font-medium text-[#6B7280]"
        >
          Cancel
        </button>
      </div>
    </li>
  );
}

function CreateTagModal({
  onClose,
  onCreated,
  pending,
  startTransition,
  setError,
}: {
  onClose: () => void;
  onCreated: (tag: ServiceTag) => void;
  pending: boolean;
  startTransition: (fn: () => void) => void;
  setError: (msg: string | null) => void;
}) {
  const [label, setLabel] = useState("");
  const [vertical, setVertical] = useState("hair");
  const [synonyms, setSynonyms] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("label", label);
    fd.set("vertical", vertical);
    fd.set("synonyms", synonyms);
    fd.set("sort_order", sortOrder);
    startTransition(async () => {
      const result = await createTag(fd);
      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }
      // Optimistic: build a local tag so UI updates immediately.
      onCreated({
        id: crypto.randomUUID(),
        slug: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
        label,
        vertical,
        synonyms: synonyms.split(",").map((s) => s.trim()).filter(Boolean),
        sort_order: Number(sortOrder) || 0,
        active: true,
      });
      setError(null);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md space-y-4 rounded-t-[20px] bg-white p-5 shadow-xl sm:rounded-[20px]"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-semibold text-[#1a2332]">New tag</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#6B7280] hover:bg-[#F4F8FB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div>
          <label className="text-[13px] font-medium text-[#1a2332]">Label</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
            maxLength={60}
            className="mt-2 block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[13px] font-medium text-[#1a2332]">Vertical</label>
            <input
              type="text"
              value={vertical}
              onChange={(e) => setVertical(e.target.value)}
              className="mt-2 block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
            />
          </div>
          <div>
            <label className="text-[13px] font-medium text-[#1a2332]">Sort order</label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-2 block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
            />
          </div>
        </div>
        <div>
          <label className="text-[13px] font-medium text-[#1a2332]">
            Synonyms <span className="font-normal text-[#9CA3AF]">(comma separated)</span>
          </label>
          <input
            type="text"
            value={synonyms}
            onChange={(e) => setSynonyms(e.target.value)}
            placeholder="gents cut, men cut, boys cut"
            className="mt-2 block min-h-[44px] w-full rounded-[10px] border border-[#E3EBF2] bg-white px-3 text-[14px] text-[#1a2332] outline-none focus:border-[#1a2332]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] border border-[#E3EBF2] text-[13px] font-medium text-[#1a2332]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] bg-[#1a2332] text-[13px] font-medium text-white disabled:opacity-60"
          >
            {pending ? "Creating…" : "Create tag"}
          </button>
        </div>
      </form>
    </div>
  );
}
