import type { Lang } from '../shared/i18n/index.js';

export const FREE_UNTIL = new Date('2027-01-21T00:00:00+03:00').getTime();
export const PLANS = [
  { id: 'plus', name: 'Low+', badge: '+', price: [49, 1.99, 1.99, 149] },
  { id: 'ultra', name: 'Low Ultra', badge: '++', price: [99, 3.99, 3.99, 299] },
  { id: 'ultimate', name: 'Low Ultimate', badge: '✦', price: [149, 5.99, 5.99, 449] },
];

export function localPrice(p: number[]): string {
  const code = navigator.language.slice(0, 2);
  const i = code === 'tr' ? 0 : ['de', 'fr', 'es'].includes(code) ? 1 : code === 'ru' ? 3 : 2;
  return new Intl.NumberFormat(navigator.language, { style: 'currency', currency: ['TRY', 'EUR', 'USD', 'RUB'][i] }).format(p[i]);
}

// [nav, hint, button, free, month, select, active, badge, support, soon, nameColor, capes, animated]
const TEXT: Record<Lang, string[]> = {
  tr: ['Abonelikler', 'Oynamak için bir profil oluştur.', 'Profillerime Git', '20 Ocak 2027’ye kadar ücretsiz', 'ay', 'Seç', 'Aktif', 'Oyun içinde isminin yanında özel rozet', 'LOW Client’ın gelişimine destek', 'Yakında', 'İsim rengi', 'Özel pelerin paketi', 'Hareketli pelerin'],
  en: ['Subscriptions', 'Create a profile to start playing.', 'My profiles', 'Free until 20 January 2027', 'month', 'Choose', 'Active', 'Special badge next to your name in game', 'Support LOW Client development', 'Coming soon', 'Name colour', 'Exclusive cape pack', 'Animated cape'],
  de: ['Abos', 'Erstelle ein Profil, um zu spielen.', 'Meine Profile', 'Gratis bis 20. Januar 2027', 'Monat', 'Wählen', 'Aktiv', 'Besonderes Abzeichen neben deinem Namen', 'Unterstütze die Entwicklung', 'Bald', 'Namensfarbe', 'Exklusives Cape-Paket', 'Animiertes Cape'],
  es: ['Suscripciones', 'Crea un perfil para jugar.', 'Mis perfiles', 'Gratis hasta el 20 de enero de 2027', 'mes', 'Elegir', 'Activo', 'Insignia especial junto a tu nombre', 'Apoya el desarrollo', 'Pronto', 'Color de nombre', 'Pack de capas exclusivo', 'Capa animada'],
  fr: ['Abonnements', 'Crée un profil pour jouer.', 'Mes profils', 'Gratuit jusqu’au 20 janvier 2027', 'mois', 'Choisir', 'Actif', 'Badge spécial à côté de ton pseudo', 'Soutiens le développement', 'Bientôt', 'Couleur du pseudo', 'Pack de capes exclusif', 'Cape animée'],
  ru: ['Подписки', 'Создайте профиль, чтобы играть.', 'Мои профили', 'Бесплатно до 20 января 2027', 'мес.', 'Выбрать', 'Активно', 'Особый значок рядом с ником в игре', 'Поддержка разработки', 'Скоро', 'Цвет ника', 'Эксклюзивные плащи', 'Анимированный плащ'],
};
export const subsText = (lang: Lang): string[] => TEXT[lang] ?? TEXT.en;
