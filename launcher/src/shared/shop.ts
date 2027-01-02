// Mağazada tek tek alınabilen özellikler. Paketler bunların bir kısmını içerir.
export const SHOP_ITEMS = [
  { id: 'color', kind: 'color', icon: 'Aa', tr: 'İsim rengi', en: 'Name colour', price: [19, 0.79, 0.79, 59] },
  { id: 'lc_ice', kind: 'cape', icon: '', tr: 'Buz pelerini', en: 'Ice cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_moon', kind: 'cape', icon: '', tr: 'Hilal pelerini', en: 'Crescent cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_flame', kind: 'cape', icon: '', tr: 'Alev pelerini', en: 'Flame cape', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_cross', kind: 'cape', icon: '', tr: 'Haç pelerini', en: 'Cross cape', price: [39, 1.49, 1.49, 119] },
  { id: 'lc_ghast', kind: 'cape', icon: '', tr: 'Ghast pelerini', en: 'Ghast cape', price: [39, 1.49, 1.49, 119] },
  { id: 'anim', kind: 'effect', icon: '✨', tr: 'Pelerin animasyonu', en: 'Cape animation', price: [49, 1.99, 1.99, 149] },
  { id: 'lc_ruby', kind: 'cape', tr: 'Yakut pelerini', en: 'Ruby cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_emerald', kind: 'cape', tr: 'Zümrüt pelerini', en: 'Emerald cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_sapphire', kind: 'cape', tr: 'Safir pelerini', en: 'Sapphire cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_sunrise', kind: 'cape', tr: 'Şafak pelerini', en: 'Sunrise cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_ocean', kind: 'cape', tr: 'Okyanus pelerini', en: 'Ocean cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_lava', kind: 'cape', tr: 'Lav pelerini', en: 'Lava cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_forest', kind: 'cape', tr: 'Orman pelerini', en: 'Forest cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_candy', kind: 'cape', tr: 'Şeker pelerini', en: 'Candy cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_night', kind: 'cape', tr: 'Yıldızlı Gece pelerini', en: 'Starry Night cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_gold', kind: 'cape', tr: 'Altın pelerini', en: 'Gold cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_snow', kind: 'cape', tr: 'Kar pelerini', en: 'Snow cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'lc_love', kind: 'cape', tr: 'Kalp pelerini', en: 'Heart cape', icon: '', price: [29, 0.99, 0.99, 89] },
  { id: 'pet_ez_buddy', kind: 'pet', tr: 'Dost', en: 'Buddy', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_ghost', kind: 'pet', tr: 'Hayalet', en: 'Ghost', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_slime', kind: 'pet', tr: 'Balçık', en: 'Slime', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_fire_spirit', kind: 'pet', tr: 'Ateş Ruhu', en: 'Fire Spirit', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_cloud', kind: 'pet', tr: 'Bulut', en: 'Cloud', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_bee', kind: 'pet', tr: 'Arı', en: 'Bee', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'pet_ufo', kind: 'pet', tr: 'UFO', en: 'UFO', icon: '🐾', price: [59, 2.49, 2.49, 179] },
  { id: 'emote_wave', kind: 'emote', tr: 'El sallama', en: 'Wave', icon: '👋', price: [25, 0.99, 0.99, 79] },
  { id: 'emote_dance', kind: 'emote', tr: 'Dans', en: 'Dance', icon: '🕺', price: [25, 0.99, 0.99, 79] },
  { id: 'emote_clap', kind: 'emote', tr: 'Alkış', en: 'Clap', icon: '👏', price: [25, 0.99, 0.99, 79] },
  { id: 'emote_zombie', kind: 'emote', tr: 'Zombi', en: 'Zombie', icon: '🧟', price: [25, 0.99, 0.99, 79] },
  { id: 'emote_salute', kind: 'emote', tr: 'Selam', en: 'Salute', icon: '🫡', price: [25, 0.99, 0.99, 79] },
  { id: 'emote_headbang', kind: 'emote', tr: 'Kafa sallama', en: 'Headbang', icon: '🤘', price: [25, 0.99, 0.99, 79] },
  { id: 'fx_hearts', kind: 'effect', tr: 'Kalpler', en: 'Hearts', icon: '❤️', price: [35, 1.29, 1.29, 99] },
  { id: 'fx_notes', kind: 'effect', tr: 'Notalar', en: 'Notes', icon: '🎵', price: [35, 1.29, 1.29, 99] },
  { id: 'fx_flames', kind: 'effect', tr: 'Alevler', en: 'Flames', icon: '🔥', price: [35, 1.29, 1.29, 99] },
  { id: 'fx_stars', kind: 'effect', tr: 'Yıldız tozu', en: 'Stardust', icon: '✨', price: [35, 1.29, 1.29, 99] },
  { id: 'fx_sparkle', kind: 'effect', tr: 'Yeşil ışıltı', en: 'Green sparkle', icon: '🍀', price: [35, 1.29, 1.29, 99] },
  { id: 'fx_magic', kind: 'effect', tr: 'Büyü', en: 'Magic', icon: '🔮', price: [35, 1.29, 1.29, 99] },
  { id: 'color_blue', kind: 'color', tr: 'Lacivert isim', en: 'Blue name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
  { id: 'color_purple', kind: 'color', tr: 'Mor isim', en: 'Purple name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
  { id: 'color_teal', kind: 'color', tr: 'Turkuaz isim', en: 'Teal name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
  { id: 'color_crimson', kind: 'color', tr: 'Bordo isim', en: 'Crimson name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
  { id: 'color_white', kind: 'color', tr: 'Beyaz isim', en: 'White name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
  { id: 'color_forest', kind: 'color', tr: 'Koyu yeşil isim', en: 'Dark green name', icon: 'Aa', price: [9, 0.39, 0.39, 29] },
];

export const PLAN_PERKS: Record<string, string[]> = {
  plus: ['color', 'lc_ice', 'lc_moon', 'lc_flame'],
  ultra: ['color', 'lc_ice', 'lc_moon', 'lc_flame', 'lc_cross', 'emote_wave', 'emote_dance', 'emote_clap', 'fx_hearts', 'fx_notes', 'fx_flames'],
  ultimate: ['color', 'lc_ice', 'lc_moon', 'lc_flame', 'lc_cross', 'lc_ghast', 'lc_crewmate', 'anim', 'emote_wave', 'emote_dance', 'emote_clap', 'emote_zombie', 'emote_salute', 'emote_headbang', 'fx_hearts', 'fx_notes', 'fx_flames', 'fx_stars', 'fx_sparkle', 'fx_magic', 'pet_ez_buddy', 'pet_ghost', 'pet_slime', 'pet_fire_spirit', 'pet_cloud', 'pet_bee', 'pet_ufo', 'color_blue', 'color_purple', 'color_teal', 'color_crimson', 'color_white', 'color_forest', 'lc_ruby', 'lc_emerald', 'lc_sapphire', 'lc_sunrise', 'lc_ocean', 'lc_lava', 'lc_forest', 'lc_candy', 'lc_night', 'lc_gold', 'lc_snow', 'lc_love'],
};

/** Paket üyelerinin tekli ürünlerdeki indirimi (yüzde). */
export const PLAN_DISCOUNT: Record<string, number> = { plus: 10, ultra: 20, ultimate: 30 };

export function perksOf(plan: string | undefined, owned: string[] | undefined): string[] {
  return [...new Set([...(PLAN_PERKS[plan ?? ''] ?? []), ...(owned ?? [])])];
}
