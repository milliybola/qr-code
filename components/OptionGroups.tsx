"use client";

import { useEffect, useState } from "react";
import type { MenuOption, MenuOptionGroup } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { isComboSlot, type Picks } from "@/lib/options";
import SafeImage from "./SafeImage";
import { IconClose } from "./Icons";

const Check = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const rule = (g: MenuOptionGroup) =>
  g.minSelect > 0
    ? g.minSelect === g.maxSelect
      ? g.maxSelect === 1
        ? "Majburiy"
        : `Majburiy · ${g.maxSelect} ta`
      : `Majburiy · ${g.minSelect}–${g.maxSelect} ta`
    : `Ixtiyoriy${g.maxSelect > 1 ? ` · ko'pi bilan ${g.maxSelect} ta` : ""}`;

/** Mahsulot oynasidagi variantlar: oddiy guruh — ro'yxat, kombo uyasi — qator + rasmli tanlash oynasi */
export default function OptionGroups({
  groups,
  picks,
  basePrice,
  warn,
  onToggle,
}: {
  groups: MenuOptionGroup[];
  picks: Picks;
  /** Bitta tanlovli majburiy guruhda yakuniy narx ko'rsatiladi (o'lcham: «Katta — 65 000») */
  basePrice: number;
  /** Tanlanmagan majburiy guruh (qizil bilan belgilanadi) */
  warn?: string;
  onToggle: (g: MenuOptionGroup, o: MenuOption) => void;
}) {
  const [pickerFor, setPickerFor] = useState<MenuOptionGroup | null>(null);

  return (
    <div className="mt-5 space-y-5">
      {groups.map((g) => {
        const chosen = picks[g.uuid] ?? [];
        if (isComboSlot(g)) {
          const cur = g.options.find((o) => chosen.includes(o.uuid));
          return (
            <button
              key={g.uuid}
              type="button"
              onClick={() => setPickerFor(g)}
              className={`flex w-full items-center gap-3 rounded-tile border bg-white px-3 py-2.5 text-left ${warn === g.uuid ? "border-sale" : "border-line"}`}
            >
              <span className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full bg-chip">
                <SafeImage src={cur?.image} alt="" sizes="52px" iconSize={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-semibold text-muted">{g.name}</span>
                <span className={`block text-[15px] font-extrabold ${cur ? "text-ink" : "text-sale"}`}>{cur?.name ?? "Tanlang"}</span>
                {cur && cur.priceDelta > 0 && <span className="block text-[12.5px] font-bold text-[#9A3412]">+{formatPrice(cur.priceDelta)}</span>}
              </span>
              <span className="shrink-0 text-[13.5px] font-bold text-green">Almashtirish ›</span>
            </button>
          );
        }
        const single = g.maxSelect === 1;
        return (
          <section key={g.uuid}>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h3 className={`text-[16px] font-extrabold ${warn === g.uuid ? "text-sale" : "text-ink"}`}>{g.name}</h3>
              <span className="text-[12px] font-semibold text-muted">{rule(g)}</span>
            </div>
            <div className="space-y-1.5">
              {g.options.map((o) => {
                const on = chosen.includes(o.uuid);
                const price =
                  single && g.minSelect > 0 ? formatPrice(basePrice + o.priceDelta) : o.priceDelta > 0 ? `+${formatPrice(o.priceDelta)}` : "";
                return (
                  <button
                    key={o.uuid}
                    type="button"
                    disabled={!o.available}
                    aria-pressed={on}
                    onClick={() => onToggle(g, o)}
                    className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-card border px-3.5 text-left disabled:opacity-45 ${
                      on ? "border-green bg-green-soft" : "border-line bg-white"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 ${single ? "rounded-full" : "rounded-md"} ${
                          on ? "border-green bg-green text-white" : "border-faint"
                        }`}
                      >
                        {on && <Check size={12} />}
                      </span>
                      <span className="truncate text-[15px] font-semibold text-ink">
                        {o.name}
                        {!o.available && " (tugagan)"}
                      </span>
                    </span>
                    {price && <span className="shrink-0 text-[14px] font-bold text-ink-2 tabular-nums">{price}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <ComboPicker
        group={pickerFor}
        picked={pickerFor ? picks[pickerFor.uuid] ?? [] : []}
        onClose={() => setPickerFor(null)}
        onPick={(g, o) => {
          if (!(picks[g.uuid] ?? []).includes(o.uuid)) onToggle(g, o);
          setPickerFor(null);
        }}
      />
    </div>
  );
}

/** Kombo uyasi uchun rasmli tanlash oynasi (mahsulot oynasi ustida) */
function ComboPicker({
  group,
  picked,
  onClose,
  onPick,
}: {
  group: MenuOptionGroup | null;
  picked: string[];
  onClose: () => void;
  onPick: (g: MenuOptionGroup, o: MenuOption) => void;
}) {
  useEffect(() => {
    if (!group) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation(); // faqat shu oyna yopilsin, mahsulot oynasi emas
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [group, onClose]);

  if (!group) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`${group.name} — tanlang`}>
      <button type="button" aria-label="Yopish" onClick={onClose} className="anim-fade absolute inset-0 bg-black/45" />
      <div className="anim-sheet relative flex max-h-[85svh] w-full max-w-lg flex-col overflow-hidden rounded-t-sheet bg-white sm:rounded-sheet">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-[18px] font-black tracking-heading text-ink">{group.name} — tanlang</h2>
          <button type="button" onClick={onClose} aria-label="Yopish" className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-ink">
            <IconClose size={20} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto overscroll-contain p-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:grid-cols-3">
          {group.options.map((o) => {
            const on = picked.includes(o.uuid);
            return (
              <button
                key={o.uuid}
                type="button"
                disabled={!o.available}
                aria-pressed={on}
                onClick={() => onPick(group, o)}
                className={`relative flex flex-col items-center gap-1.5 rounded-card px-2 pb-2.5 pt-3 text-center disabled:opacity-45 ${
                  on ? "border-2 border-green bg-green-soft" : "border border-line bg-white"
                }`}
              >
                {on && (
                  <span className="absolute right-2 top-2 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-green text-white">
                    <Check />
                  </span>
                )}
                <span className="relative h-[88px] w-[88px] overflow-hidden rounded-full bg-chip">
                  <SafeImage src={o.image} alt={o.name} sizes="88px" iconSize={28} />
                </span>
                <span className="text-[14px] font-bold leading-tight text-ink">{o.name}</span>
                <span
                  className={`rounded-lg px-2 py-0.5 text-[12px] font-bold ${
                    !o.available ? "bg-chip text-muted" : o.priceDelta > 0 ? "bg-[#FFEDD5] text-[#9A3412]" : "bg-green-tint text-green"
                  }`}
                >
                  {!o.available ? "Mavjud emas" : o.priceDelta > 0 ? `+${formatPrice(o.priceDelta)}` : "Narxga kiradi"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
