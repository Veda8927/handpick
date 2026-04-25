"use client";

import { useMemo, useState, useTransition, useEffect, useCallback, useRef } from "react";
import { Check, Copy, Plus, Trash2, AlertCircle, ChevronLeft, ChevronRight, MoreVertical } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { DAY_LABELS, DAY_SHORT_LABELS } from "@/lib/scheduling";
import { saveWeeklyHours } from "./actions";

interface Shift { open: string; close: string }
interface DayState { enabled: boolean; shifts: Shift[]; discount: number }
interface WeeklyShift { day_of_week: number; open_at: string; close_at: string; discount: number }
interface Props { initialShifts: WeeklyShift[] }
type View = "normal" | "calendar";

function groupInitial(shifts: WeeklyShift[]): DayState[] {
  const days: DayState[] = Array.from({ length: 7 }, () => ({
    enabled: false, shifts: [{ open: "09:00", close: "18:00" }], discount: 0,
  }));
  const byDay = new Map<number, { shifts: Shift[]; discount: number }>();
  for (const s of shifts) {
    if (!byDay.has(s.day_of_week)) byDay.set(s.day_of_week, { shifts: [], discount: s.discount });
    byDay.get(s.day_of_week)!.shifts.push({ open: s.open_at.slice(0, 5), close: s.close_at.slice(0, 5) });
    if (s.discount > byDay.get(s.day_of_week)!.discount) {
      byDay.get(s.day_of_week)!.discount = s.discount;
    }
  }
  for (const [dow, data] of byDay) {
    days[dow] = { enabled: true, shifts: data.shifts, discount: data.discount };
  }
  return days;
}

function serializeState(days: DayState[]): string {
  return JSON.stringify(days.map((d) => ({
    e: d.enabled, s: d.shifts, d: d.discount,
  })));
}

export default function AvailabilityClient({ initialShifts }: Props) {
  const [days, setDays] = useState<DayState[]>(() => groupInitial(initialShifts));
  const [view, setView] = useState<View>("normal");
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => serializeState(groupInitial(initialShifts)));

  const isDirty = serializeState(days) !== savedSnapshot;

  // Warn user when navigating away with unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Intercept Next.js link clicks when dirty
  useEffect(() => {
    if (!isDirty) return;
    function handleClick(e: MouseEvent) {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
      if (!confirm("You have unsaved changes. Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [isDirty]);

  function updateDay(i: number, fn: (d: DayState) => DayState) {
    setDays((ds) => ds.map((d, idx) => (idx === i ? fn(d) : d)));
    setSaved(false);
  }
  function toggleDay(i: number) {
    updateDay(i, (d) => ({ ...d, enabled: !d.enabled, shifts: d.shifts.length === 0 ? [{ open: "09:00", close: "18:00" }] : d.shifts }));
  }
  function setShiftTime(di: number, si: number, field: "open" | "close", val: string) {
    updateDay(di, (d) => ({ ...d, shifts: d.shifts.map((s, idx) => (idx === si ? { ...s, [field]: val } : s)) }));
  }
  function addShift(di: number) {
    updateDay(di, (d) => {
      const last = d.shifts[d.shifts.length - 1];
      return { ...d, shifts: [...d.shifts, { open: last?.close ?? "12:00", close: "18:00" }] };
    });
  }
  function removeShift(di: number, si: number) {
    updateDay(di, (d) => {
      const newShifts = d.shifts.filter((_, idx) => idx !== si);
      return { ...d, shifts: newShifts, enabled: newShifts.length > 0 };
    });
  }
  function setDiscount(di: number, val: string) {
    const n = Number(val);
    // Cap at 50% to match server-side pricing_rules constraint (-50 to 100)
    updateDay(di, (d) => ({ ...d, discount: Number.isFinite(n) ? Math.max(0, Math.min(50, Math.round(n))) : 0 }));
  }
  const copyMonToWeekdays = useCallback(() => {
    setDays((ds) => {
      const mon = ds[0];
      if (!mon.enabled) return ds;
      return ds.map((d, i) => {
        // Only copy to Tue–Fri (indices 1–4), skip weekends (5–6) and Mon itself (0)
        if (i >= 1 && i <= 4) return { ...mon };
        return d;
      });
    });
    setSaved(false);
  }, []);

  function handleSave() {
    setError(null);
    const shifts: Array<{
      day_of_week: number;
      shift_index: number;
      open_at: string;
      close_at: string;
      pricing_rule_id: string | null;
      discount_percent: number;
    }> = [];
    for (let i = 0; i < 7; i++) {
      const d = days[i];
      if (!d.enabled) continue;
      for (let si = 0; si < d.shifts.length; si++) {
        shifts.push({
          day_of_week: i,
          shift_index: si,
          open_at: d.shifts[si].open,
          close_at: d.shifts[si].close,
          pricing_rule_id: null,
          discount_percent: d.discount > 0 ? d.discount : 0,
        });
      }
    }
    startSaving(async () => {
      const result = await saveWeeklyHours(shifts);
      if (result && "error" in result && result.error) { setError(result.error); return; }
      setSaved(true);
      // Use functional updater to capture current days state, not stale closure
      setDays((currentDays) => {
        setSavedSnapshot(serializeState(currentDays));
        return currentDays;
      });
      setTimeout(() => setSaved(false), 2500);
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* ── View toggle — centered ── */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setView("normal")}
            className={`rounded-lg px-5 min-h-[44px] text-sm font-medium transition-colors ${
              view === "normal" ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => setView("calendar")}
            className={`rounded-lg px-5 min-h-[44px] text-sm font-medium transition-colors ${
              view === "calendar" ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Calendar
          </button>
        </div>
      </div>

      {/* ── Error ── */}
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
          </motion.div>
        )}
      </AnimatePresence>

      {view === "normal" ? (
        <NormalView
          days={days}
          toggleDay={toggleDay}
          setShiftTime={setShiftTime}
          addShift={addShift}
          removeShift={removeShift}
          copyMonToWeekdays={copyMonToWeekdays}
          setDiscount={setDiscount}
          onSave={handleSave}
          saving={saving}
          saved={saved}
          isDirty={isDirty}
        />
      ) : (
        <CalendarView days={days} />
      )}
    </motion.div>
  );
}

// ─────────────────────────────────────────────
// Normal view
// ─────────────────────────────────────────────
function NormalView({
  days, toggleDay, setShiftTime, addShift, removeShift, copyMonToWeekdays,
  setDiscount, onSave, saving, saved, isDirty,
}: {
  days: DayState[];
  toggleDay: (i: number) => void;
  setShiftTime: (di: number, si: number, field: "open" | "close", val: string) => void;
  addShift: (di: number) => void;
  removeShift: (di: number, si: number) => void;
  copyMonToWeekdays: () => void;
  setDiscount: (di: number, val: string) => void;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
  isDirty: boolean;
}) {
  const [discountOpenDay, setDiscountOpenDay] = useState<number | null>(null);
  const [menuOpenDay, setMenuOpenDay] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpenDay(null);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <section>
      {/* ── Header: "Weekly availability" + Copy + Save ── */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">Weekly availability</h2>
        <div className="flex items-center gap-2">
          {days[0].enabled && (
            <button
              type="button"
              onClick={copyMonToWeekdays}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
            >
              <Copy className="h-3 w-3" /> Copy Mon to weekdays
            </button>
          )}
          <AnimatePresence>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: 4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 4 }}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"
              >
                <Check className="h-3.5 w-3.5" /> Saved
              </motion.span>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={onSave}
            disabled={saving || !isDirty}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white transition-opacity disabled:opacity-40 hover:opacity-90"
          >
            {saving ? "Saving\u2026" : "Save"}
          </button>
        </div>
      </div>

      {/* Mobile copy button */}
      {days[0].enabled && (
        <button
          type="button"
          onClick={copyMonToWeekdays}
          className="mt-2 sm:hidden inline-flex min-h-[44px] items-center gap-1 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
        >
          <Copy className="h-3 w-3" /> Copy Mon to weekdays
        </button>
      )}

      <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {days.map((d, i) => (
          <li key={i} className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-base font-medium text-gray-900">{DAY_LABELS[i]}</span>
                {d.enabled && d.discount > 0 && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">-{d.discount}%</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Toggle checked={d.enabled} onChange={() => toggleDay(i)} label={DAY_LABELS[i]} />
                {/* 3-dot menu for discount */}
                {d.enabled && (
                  <div className="relative" ref={menuOpenDay === i ? menuRef : undefined}>
                    <button
                      type="button"
                      onClick={() => setMenuOpenDay(menuOpenDay === i ? null : i)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
                      aria-label={`${DAY_LABELS[i]} options`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {menuOpenDay === i && (
                      <div className="absolute right-0 top-12 z-20 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md">
                        <button
                          type="button"
                          onClick={() => {
                            setDiscountOpenDay(discountOpenDay === i ? null : i);
                            setMenuOpenDay(null);
                          }}
                          className="flex w-full min-h-[44px] items-center gap-3 px-4 text-sm text-gray-900 hover:bg-gray-50"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-xs font-semibold text-amber-600">%</span>
                          {discountOpenDay === i || d.discount > 0 ? "Edit discount" : "Add discount"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {d.enabled && d.shifts.map((shift, si) => (
              <div key={si} className="flex items-center gap-2">
                <input
                  type="time"
                  value={shift.open}
                  onChange={(e) => setShiftTime(i, si, "open", e.target.value)}
                  aria-label={`${DAY_LABELS[i]} start time${d.shifts.length > 1 ? ` (shift ${si + 1})` : ""}`}
                  className="min-h-[44px] flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm tabular-nums text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="time"
                  value={shift.close}
                  onChange={(e) => setShiftTime(i, si, "close", e.target.value)}
                  aria-label={`${DAY_LABELS[i]} end time${d.shifts.length > 1 ? ` (shift ${si + 1})` : ""}`}
                  className="min-h-[44px] flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm tabular-nums text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {d.shifts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeShift(i, si)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}

            {d.enabled && d.shifts.length < 3 && (
              <button
                type="button"
                onClick={() => addShift(i)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-dashed border-gray-300 px-3 text-xs font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
              >
                <Plus className="h-3 w-3" /> Add time period
              </button>
            )}

            {/* Discount input — shown when opened via 3-dot menu */}
            {d.enabled && (discountOpenDay === i || d.discount > 0) && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50/60 px-3 py-2">
                <span className="text-xs font-medium text-amber-700">Discount</span>
                <div className="flex items-center rounded-lg border border-amber-200 bg-white">
                  <input
                    type="number" min={0} max={50} step={5}
                    value={d.discount || ""}
                    onChange={(e) => setDiscount(i, e.target.value)}
                    placeholder="0"
                    inputMode="numeric"
                    className="w-14 min-h-[44px] bg-transparent pl-2 text-sm text-gray-900 outline-none"
                  />
                  <span className="pr-2 text-xs text-amber-600">%</span>
                </div>
                {d.discount > 0 && (
                  <button
                    type="button"
                    onClick={() => { setDiscount(i, "0"); setDiscountOpenDay(null); }}
                    className="ml-auto text-xs font-medium text-gray-400 transition-colors hover:text-gray-900"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─────────────────────────────────────────────
// Calendar view
// ─────────────────────────────────────────────
function CalendarView({ days }: { days: DayState[] }) {
  const [monthOffset, setMonthOffset] = useState(0);

  const grid = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const baseMonth = now.getMonth() + monthOffset;
    const viewDate = new Date(year, baseMonth, 1);
    const viewYear = viewDate.getFullYear();
    const viewMonth = viewDate.getMonth();
    const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstDow = (viewDate.getDay() + 6) % 7;
    const cells: Array<{ day: number | null; dow: number }> = [];
    for (let i = 0; i < firstDow; i++) cells.push({ day: null, dow: i });
    for (let d = 1; d <= lastDay; d++) {
      const date = new Date(viewYear, viewMonth, d);
      cells.push({ day: d, dow: (date.getDay() + 6) % 7 });
    }
    while (cells.length % 7 !== 0) cells.push({ day: null, dow: cells.length % 7 });

    const monthName = viewDate.toLocaleDateString(undefined, { month: "long" });
    const yearStr = String(viewYear);
    const isCurrentMonth = viewMonth === now.getMonth() && viewYear === now.getFullYear();

    return { cells, monthName, yearStr, today: now.getDate(), month: viewMonth, year: viewYear, isCurrentMonth };
  }, [monthOffset]);

  const openCount = days.filter((d) => d.enabled).length;
  const totalShifts = days.reduce((sum, d) => sum + (d.enabled ? d.shifts.length : 0), 0);
  const totalHours = days.reduce((sum, d) => {
    if (!d.enabled) return sum;
    return sum + d.shifts.reduce((s, sh) => {
      const [oh, om] = sh.open.split(":").map(Number);
      const [ch, cm] = sh.close.split(":").map(Number);
      return s + (ch * 60 + cm - oh * 60 - om) / 60;
    }, 0);
  }, 0);

  function fmtTime(t: string) {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "pm" : "am";
    const h12 = h % 12 || 12;
    return m === 0 ? `${h12}${ampm}` : `${h12}:${String(m).padStart(2, "0")}${ampm}`;
  }

  return (
    <section className="space-y-4">
      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white px-4 py-3 shadow-sm">
          <p className="text-2xl font-semibold text-gray-900">{openCount}</p>
          <p className="text-xs text-gray-500">days open</p>
        </div>
        <div className="rounded-xl bg-white px-4 py-3 shadow-sm">
          <p className="text-2xl font-semibold text-gray-900">{totalShifts}</p>
          <p className="text-xs text-gray-500">time slots</p>
        </div>
        <div className="rounded-xl bg-white px-4 py-3 shadow-sm">
          <p className="text-2xl font-semibold text-gray-900">{Math.round(totalHours)}</p>
          <p className="text-xs text-gray-500">hrs / week</p>
        </div>
      </div>

      {/* ── Calendar card ── */}
      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          <button
            type="button"
            onClick={() => setMonthOffset((o) => o - 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <p className="text-base font-semibold text-gray-900">{grid.monthName}</p>
            <p className="text-xs text-gray-400">{grid.yearStr}</p>
          </div>
          <button
            type="button"
            onClick={() => setMonthOffset((o) => o + 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-t border-gray-100 px-3">
          {DAY_SHORT_LABELS.map((l) => (
            <div key={l} className="py-2.5 text-center text-xs font-medium text-gray-400">
              {l}
            </div>
          ))}
        </div>

        <div className="px-3 pb-4">
          <div className="grid grid-cols-7 gap-px rounded-lg bg-gray-100">
            {grid.cells.map((cell, idx) => {
              if (cell.day === null) return <div key={idx} className="bg-white" />;
              const d = days[cell.dow];
              const isOpen = d.enabled;
              const hasDiscount = isOpen && d.discount > 0;
              const shiftCount = isOpen ? d.shifts.length : 0;
              const now = new Date();
              const isToday = cell.day === grid.today && grid.isCurrentMonth;
              const isPast = new Date(grid.year, grid.month, cell.day) < new Date(now.getFullYear(), now.getMonth(), now.getDate());

              return (
                <div
                  key={idx}
                  className={`group relative flex min-h-[56px] flex-col items-center justify-start bg-white pt-2 transition-colors sm:min-h-[72px] ${
                    isPast ? "opacity-40" : isOpen ? "hover:bg-gray-50" : ""
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                      isToday
                        ? "bg-gray-900 font-semibold text-white"
                        : isOpen && !isPast
                          ? "font-medium text-gray-900"
                          : "font-medium text-gray-300"
                    }`}
                  >
                    {cell.day}
                  </span>

                  {isOpen && !isPast && (
                    <div className="mt-1 flex items-center gap-0.5">
                      {Array.from({ length: Math.min(shiftCount, 3) }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 w-1.5 rounded-full ${hasDiscount ? "bg-amber-500" : "bg-emerald-400"}`}
                        />
                      ))}
                    </div>
                  )}

                  {isOpen && !isPast && (
                    <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 hidden -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 shadow-md group-hover:block">
                      <div className="whitespace-nowrap text-xs text-white">
                        {d.shifts.map((sh, si) => (
                          <p key={si}>{fmtTime(sh.open)} – {fmtTime(sh.close)}</p>
                        ))}
                        {hasDiscount && (
                          <p className="mt-1 font-medium text-amber-400">-{d.discount}% off</p>
                        )}
                      </div>
                      <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-gray-900" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="flex gap-0.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /></span>
              Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Multi-shift
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="flex gap-0.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" /></span>
              Discount
            </span>
          </div>
          {monthOffset !== 0 && (
            <button
              type="button"
              onClick={() => setMonthOffset(0)}
              className="text-xs font-medium text-gray-500 transition-colors hover:text-gray-900"
            >
              Today
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// Toggle
// ─────────────────────────────────────────────
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onChange}
      className={`relative inline-flex h-7 w-[48px] shrink-0 items-center rounded-full transition-colors duration-200 ${checked ? "bg-emerald-500" : "bg-gray-300"}`}
    >
      <span className={`inline-block h-[22px] w-[22px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "translate-x-[23px]" : "translate-x-[3px]"}`} />
    </button>
  );
}
