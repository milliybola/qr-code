/**
 * Variant tanlash (o'lcham, sous, kombo uyasi) — sof yordamchilar.
 * Narxni server qayta hisoblaydi; bu yerdagi summa faqat ko'rsatish uchun.
 */
import type { MenuOption, MenuOptionGroup } from "./api";

/** Savatga tushgan variant */
export interface PickedOption {
  uuid: string;
  name: string;
  priceDelta: number;
}

export type Picks = Record<string, string[]>;

/** Kombo uyasi («1-pitsa»): har bir variant menyudagi mahsulotga bog'langan — rasmli oyna bilan tanlanadi */
export const isComboSlot = (g: MenuOptionGroup) => g.maxSelect === 1 && g.options.every((o) => !!o.product);

/** Majburiy bitta tanlovli guruhda standart (hamkor belgilagan), bo'lmasa birinchi mavjud variant oldindan tanlanadi */
export function defaultPicks(groups: MenuOptionGroup[]): Picks {
  const out: Picks = {};
  for (const g of groups) {
    if (g.minSelect < 1 || g.maxSelect !== 1) continue;
    const first = g.options.find((o) => o.available && o.isDefault) ?? g.options.find((o) => o.available);
    if (first) out[g.uuid] = [first.uuid];
  }
  return out;
}

/** Variantni bosish: bitta tanlovlida almashtiradi (ixtiyoriyda qayta bosish bekor qiladi), ko'p tanlovlida limitgacha */
export function togglePick(picks: Picks, g: MenuOptionGroup, o: MenuOption): Picks {
  if (!o.available) return picks;
  const cur = picks[g.uuid] ?? [];
  if (g.maxSelect === 1) return { ...picks, [g.uuid]: cur.includes(o.uuid) && g.minSelect === 0 ? [] : [o.uuid] };
  if (cur.includes(o.uuid)) return { ...picks, [g.uuid]: cur.filter((x) => x !== o.uuid) };
  return cur.length >= g.maxSelect ? picks : { ...picks, [g.uuid]: [...cur, o.uuid] };
}

export function pickedOptions(groups: MenuOptionGroup[], picks: Picks): PickedOption[] {
  return groups.flatMap((g) =>
    g.options.filter((o) => picks[g.uuid]?.includes(o.uuid)).map((o) => ({ uuid: o.uuid, name: o.name, priceDelta: o.priceDelta })),
  );
}

/** Hali tanlanmagan majburiy guruh (bo'lsa) */
export const missingGroup = (groups: MenuOptionGroup[], picks: Picks) =>
  groups.find((g) => (picks[g.uuid]?.length ?? 0) < g.minSelect);

/** Savat qatori kaliti: bir mahsulot turli variant bilan alohida qator */
export const lineKey = (uuid: string, options: { uuid: string }[] = []) =>
  options.length ? `${uuid}|${options.map((o) => o.uuid).sort().join(",")}` : uuid;

/** Tez qo'shish («+») mumkin emas: mijoz avval tanlashi kerak bo'lgan guruh bor */
export const needsChoice = (groups: MenuOptionGroup[]) => groups.some((g) => g.minSelect > 0);
