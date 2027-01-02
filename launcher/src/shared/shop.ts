// Mağazada tek tek alınabilen özellikler. Paketler bunların bir kısmını içerir.
export const SHOP_ITEMS = [
  { id: 'color', tr: 'İsim rengi', en: 'Name colour', price: [19, 0.79, 0.79, 59] },
  { id: 'lc_ice', tr: 'Buz pelerini', en: 'Ice cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_moon', tr: 'Hilal pelerini', en: 'Crescent cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_flame', tr: 'Alev pelerini', en: 'Flame cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_cross', tr: 'Haç pelerini', en: 'Cross cape', price: [39, 1.49, 1.49, 119] },
  { id: 'lc_ghast', tr: 'Ghast pelerini', en: 'Ghast cape', price: [39, 1.49, 1.49, 119] },
  { id: 'anim', tr: 'Pelerin animasyonu', en: 'Cape animation', price: [49, 1.99, 1.99, 149] },
];

export const PLAN_PERKS: Record<string, string[]> = {
  plus: ['color', 'lc_ice', 'lc_moon', 'lc_flame'],
  ultra: ['color', 'lc_ice', 'lc_moon', 'lc_flame', 'lc_cross'],
  ultimate: ['color', 'lc_ice', 'lc_moon', 'lc_flame', 'lc_cross', 'lc_ghast', 'lc_crewmate', 'anim'],
};

/** Paket üyelerinin tekli ürünlerdeki indirimi (yüzde). */
export const PLAN_DISCOUNT: Record<string, number> = { plus: 10, ultra: 20, ultimate: 30 };

export function perksOf(plan: string | undefined, owned: string[] | undefined): string[] {
  return [...new Set([...(PLAN_PERKS[plan ?? ''] ?? []), ...(owned ?? [])])];
}
