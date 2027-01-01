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

// Subscription copy and benefits are presentation-only until server-side entitlements
// and payment validation are implemented. Mark planned capabilities as "Yakında".
const TEXT: Record<Lang, { nav: string; hint: string; profiles: string; free: string; month: string; choose: string; active: string; soon: string; benefits: Record<string, string[]> }> = {
  tr: {
    nav: 'Abonelikler', hint: 'Oynamak için bir profil oluştur.', profiles: 'Profillerime Git', free: '20 Ocak 2027’ye kadar ücretsiz', month: 'ay', choose: 'Seç', active: 'Aktif', soon: 'Yakında',
    benefits: {
      plus: ['Özel LOW+ isim rozeti', 'İsim rengi seçenekleri', '3 kıyafet/kozmetik preset alanı', 'Sezonluk kozmetik varyantlarına erişim', 'Mağazada üyeye özel indirim (Yakında)'],
      ultra: ['LOW Ultra özel isim rozeti', 'Genişletilmiş kıyafet preset alanı', 'Özel pelerin/görsel yükleme (Yakında)', 'Özel emote ve görsel efektler (Yakında)', 'Her ay özel kozmetik (Yakında)', 'Arayüz ve tema özelleştirme', 'Yeni kozmetiklere erken erişim', 'Mağaza indirimi ve aylık kredi (Yakında)'],
      ultimate: ['LOW Ultimate özel isim rozeti ve isim rengi', 'En geniş kıyafet preset alanı', 'Özel pelerin/görsel yükleme (Yakında)', 'Özel emote, animasyon ve efektler (Yakında)', 'Her ay özel Ultimate kozmetik (Yakında)', 'Özel hediye ve sezonluk varyantlar', 'Yeni özellik ve kozmetiklere öncelikli erken erişim', 'Gelişmiş arayüz ve tema özelleştirme', 'En yüksek mağaza indirimi ve aylık kredi (Yakında)'],
    },
  },
  en: {
    nav: 'Subscriptions', hint: 'Create a profile to start playing.', profiles: 'My profiles', free: 'Free until 20 January 2027', month: 'month', choose: 'Choose', active: 'Active', soon: 'Coming soon',
    benefits: {
      plus: ['Exclusive LOW+ name badge', 'Name colour options', '3 outfit/cosmetic preset slots', 'Access to seasonal cosmetic variants', 'Member store discount (Coming soon)'],
      ultra: ['Exclusive LOW Ultra name badge', 'Expanded outfit preset slots', 'Custom cape/image upload (Coming soon)', 'Exclusive emotes and visual effects (Coming soon)', 'Monthly exclusive cosmetic (Coming soon)', 'Interface and theme customization', 'Early access to new cosmetics', 'Store discount and monthly credit (Coming soon)'],
      ultimate: ['Exclusive LOW Ultimate badge and name colour', 'Largest outfit preset allowance', 'Custom cape/image upload (Coming soon)', 'Exclusive emotes, animations and effects (Coming soon)', 'Monthly Ultimate cosmetic (Coming soon)', 'Exclusive gifts and seasonal variants', 'Priority early access to features and cosmetics', 'Advanced interface and theme customization', 'Highest store discount and monthly credit (Coming soon)'],
    },
  },
  de: {
    nav: 'Abos', hint: 'Erstelle ein Profil, um zu spielen.', profiles: 'Meine Profile', free: 'Gratis bis 20. Januar 2027', month: 'Monat', choose: 'Wählen', active: 'Aktiv', soon: 'Demnächst',
    benefits: {
      plus: ['Exklusives LOW+-Namensabzeichen', 'Namensfarben', '3 Outfit-/Kosmetik-Presetplätze', 'Zugang zu saisonalen Kosmetikvarianten', 'Mitgliederrabatt im Shop (Demnächst)'],
      ultra: ['Exklusives LOW-Ultra-Abzeichen', 'Mehr Outfit-Presetplätze', 'Eigenes Cape/Bild hochladen (Demnächst)', 'Exklusive Emotes und Effekte (Demnächst)', 'Monatliche exklusive Kosmetik (Demnächst)', 'Oberflächen- und Theme-Anpassung', 'Früher Zugang zu neuen Kosmetika', 'Shop-Rabatt und Monatsguthaben (Demnächst)'],
      ultimate: ['Exklusives LOW-Ultimate-Abzeichen und Namensfarbe', 'Maximale Outfit-Presetplätze', 'Eigenes Cape/Bild hochladen (Demnächst)', 'Exklusive Emotes, Animationen und Effekte (Demnächst)', 'Monatliche Ultimate-Kosmetik (Demnächst)', 'Exklusive Geschenke und Saisonvarianten', 'Bevorzugter früher Zugang zu Funktionen und Kosmetik', 'Erweiterte Oberflächen- und Theme-Anpassung', 'Höchster Shop-Rabatt und Monatsguthaben (Demnächst)'],
    },
  },
  es: {
    nav: 'Suscripciones', hint: 'Crea un perfil para jugar.', profiles: 'Mis perfiles', free: 'Gratis hasta el 20 de enero de 2027', month: 'mes', choose: 'Elegir', active: 'Activo', soon: 'Próximamente',
    benefits: {
      plus: ['Insignia exclusiva LOW+', 'Opciones de color del nombre', '3 espacios para presets cosméticos', 'Acceso a variantes cosméticas de temporada', 'Descuento en tienda para miembros (Próximamente)'],
      ultra: ['Insignia exclusiva LOW Ultra', 'Más espacios para presets', 'Subir capa/imagen propia (Próximamente)', 'Emotes y efectos visuales exclusivos (Próximamente)', 'Cosmético exclusivo mensual (Próximamente)', 'Personalización de interfaz y temas', 'Acceso anticipado a nuevos cosméticos', 'Descuento y crédito mensual en tienda (Próximamente)'],
      ultimate: ['Insignia LOW Ultimate y color de nombre exclusivos', 'Máximo espacio para presets', 'Subir capa/imagen propia (Próximamente)', 'Emotes, animaciones y efectos exclusivos (Próximamente)', 'Cosmético Ultimate mensual (Próximamente)', 'Regalos y variantes de temporada exclusivos', 'Acceso anticipado prioritario a funciones y cosméticos', 'Personalización avanzada de interfaz y temas', 'Mayor descuento y crédito mensual en tienda (Próximamente)'],
    },
  },
  fr: {
    nav: 'Abonnements', hint: 'Crée un profil pour jouer.', profiles: 'Mes profils', free: 'Gratuit jusqu’au 20 janvier 2027', month: 'mois', choose: 'Choisir', active: 'Actif', soon: 'Bientôt',
    benefits: {
      plus: ['Badge de pseudo LOW+ exclusif', 'Couleurs de pseudo', '3 emplacements de presets cosmétiques', 'Accès aux variantes cosmétiques saisonnières', 'Réduction boutique membre (Bientôt)'],
      ultra: ['Badge LOW Ultra exclusif', 'Plus d’emplacements de presets', 'Importer sa cape/image (Bientôt)', 'Emotes et effets visuels exclusifs (Bientôt)', 'Cosmétique exclusif mensuel (Bientôt)', 'Personnalisation de l’interface et des thèmes', 'Accès anticipé aux nouveaux cosmétiques', 'Réduction boutique et crédit mensuel (Bientôt)'],
      ultimate: ['Badge LOW Ultimate et couleur de pseudo exclusifs', 'Nombre maximal de presets', 'Importer sa cape/image (Bientôt)', 'Emotes, animations et effets exclusifs (Bientôt)', 'Cosmétique Ultimate mensuel (Bientôt)', 'Cadeaux et variantes saisonnières exclusifs', 'Accès anticipé prioritaire aux nouveautés', 'Personnalisation avancée de l’interface et des thèmes', 'Meilleure réduction boutique et crédit mensuel (Bientôt)'],
    },
  },
  ru: {
    nav: 'Подписки', hint: 'Создайте профиль, чтобы играть.', profiles: 'Мои профили', free: 'Бесплатно до 20 января 2027', month: 'мес.', choose: 'Выбрать', active: 'Активно', soon: 'Скоро',
    benefits: {
      plus: ['Эксклюзивный значок LOW+', 'Цвет ника', '3 слота косметических образов', 'Сезонные варианты косметики', 'Скидка в магазине для участников (Скоро)'],
      ultra: ['Эксклюзивный значок LOW Ultra', 'Больше слотов образов', 'Загрузка своего плаща/изображения (Скоро)', 'Эксклюзивные эмоции и эффекты (Скоро)', 'Ежемесячная эксклюзивная косметика (Скоро)', 'Настройка интерфейса и тем', 'Ранний доступ к новой косметике', 'Скидка и ежемесячный кредит магазина (Скоро)'],
      ultimate: ['Эксклюзивный значок LOW Ultimate и цвет ника', 'Максимум слотов образов', 'Загрузка своего плаща/изображения (Скоро)', 'Эксклюзивные эмоции, анимации и эффекты (Скоро)', 'Ежемесячная косметика Ultimate (Скоро)', 'Эксклюзивные подарки и сезонные варианты', 'Приоритетный ранний доступ к функциям и косметике', 'Расширенная настройка интерфейса и тем', 'Максимальная скидка и ежемесячный кредит магазина (Скоро)'],
    },
  },
};
export const subsText = (lang: Lang) => TEXT[lang] ?? TEXT.en;
