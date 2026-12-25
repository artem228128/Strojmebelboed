// Texts around a price: what it covers, what it doesn't, how long it stands. Used by the configurator,
// the IKEA page and staff.
import type { Locale } from "@/i18n/dict";

type L = Record<Locale, string>;
const l = (nl: string, en: string, es: string, ru: string): L => ({ nl, en, es, ru });

const T = {
  assembly: l("Met montage", "With installation", "Con montaje", "С монтажом"),
  postcode: l("Postcode", "Postcode", "Código postal", "Почтовый индекс"),
  subtotal: l("Subtotaal", "Subtotal", "Subtotal", "Промежуточный итог"),
  without: l("Zonder", "Without", "Sin", "Без учёта"),
  askFull: l("Stuur uw aanvraag, dan rekenen we het volledige bedrag uit.", "Send your request and we work out the full amount.", "Envíe su solicitud y calculamos el importe completo.", "Отправьте заявку, и мы посчитаем полную сумму."),
  validUntil: l("Geldig tot en met {d}", "Valid until {d}", "Válido hasta el {d}", "Действует до {d}"),
  noAssembly: l("Montage zit niet in deze prijs.", "Installation is not in this price.", "El montaje no está incluido en este precio.", "Монтаж в цену не входит."),
  zone: l("Vul uw postcode in voor de bezorgkosten in uw regio.", "Enter your postcode for the delivery cost in your area.", "Indique su código postal para el coste de entrega en su zona.", "Укажите индекс, чтобы учесть доставку в ваш район."),
  check: l("We controleren nog maat en boring van een deel van de fronten.", "We still check the size and drilling of some fronts.", "Aún comprobamos la medida y el taladrado de algunos frentes.", "Размер и присадку части фасадов ещё проверим."),
  fronts: l("Fronten en panelen", "Fronts and panels", "Frentes y paneles", "Фасады и панели"),
  link: l("Link", "Link", "Enlace", "Ссылка"),
  copied: l("Gekopieerd", "Copied", "Copiado", "Скопировано"),
  linkFail: l("Mislukt", "Failed", "Error", "Ошибка"),
  linkManual: l("Kopieer de link naar uw ontwerp:", "Copy the link to your design:", "Copie el enlace a su diseño:", "Скопируйте ссылку на проект:"),
  linkGone: l("Dit ontwerp is niet gevonden of de link is verlopen.", "This design was not found or the link has expired.", "No se encontró este diseño o el enlace ha caducado.", "Проект не найден или срок ссылки истёк."),
  versions: l("Eerdere versies", "Earlier versions", "Versiones anteriores", "Прошлые версии"),
  version: l("Versie {n}", "Version {n}", "Versión {n}", "Версия {n}"),
} satisfies Record<string, L>;
const MISSING: Record<string, L> = {
  material: l("een deel van het materiaal", "some materials", "parte del material", "части материалов"),
  delivery: l("levering", "delivery", "entrega", "доставки"),
  assembly: l("montage", "installation", "montaje", "монтажа"),
  prices: l("actuele prijzen", "up-to-date prices", "precios actualizados", "актуальных цен"),
  rows: l("fronten in een afwijkende maat", "fronts in a special size", "frentes de medida especial", "нестандартных фасадов"),
};

export type QuoteTexts = Record<keyof typeof T, string>;
export const quoteTexts = (lang: Locale) => Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[lang]])) as QuoteTexts;
export const missingText = (keys: string[], lang: Locale) => keys.map((k) => MISSING[k]?.[lang] ?? k).join(", ");
