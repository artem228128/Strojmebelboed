import type { Locale } from "@/i18n/dict";
type L = Record<Locale, string>;
const l = (nl: string, en: string, es: string, ru: string): L => ({ nl, en, es, ru });
const T = {
  title: l("Complete sets", "Complete kits", "Juegos completos", "Готовые комплекты"),
  lead: l("Alles wat u voor één klus nodig hebt, in de juiste aantallen.", "Everything one job needs, in the right quantities.", "Todo lo que necesita un trabajo, en las cantidades correctas.", "Всё, что нужно для одной задачи, в правильном количестве."),
  parts: l("{n} onderdelen", "{n} parts", "{n} piezas", "Деталей: {n}"),
  contents: l("Inhoud", "Contents", "Contenido", "Состав"),
  required: l("verplicht", "required", "obligatorio", "обязательно"),
  optional: l("optioneel", "optional", "opcional", "по желанию"),
  sets: l("Aantal sets", "Number of kits", "Número de juegos", "Сколько комплектов"),
  removed: l("Zonder dit onderdeel werkt de set niet: {x}. Zet het terug om de prijs te zien.", "The kit doesn't work without: {x}. Put it back to see the price.", "El juego no funciona sin: {x}. Vuelva a incluirlo para ver el precio.", "Без этой детали комплект не работает: {x}. Верните её, чтобы увидеть цену."),
  gone: l("Een verplicht onderdeel is nu niet te krijgen. Vraag ons om een alternatief.", "A required part is not available now. Ask us for an alternative.", "Una pieza obligatoria no está disponible. Pídanos una alternativa.", "Обязательной детали сейчас нет. Спросите нас о замене."),
  onOrder: l("Een deel is op bestelling. We bevestigen de levertijd na uw aanvraag.", "Some parts are on order. We confirm the delivery time after your request.", "Algunas piezas son bajo pedido. Confirmamos el plazo tras su solicitud.", "Часть деталей под заказ. Срок подтвердим после заявки."),
  add: l("Set in winkelwagen", "Add kit to cart", "Añadir juego a la cesta", "Комплект в корзину"),
  ask: l("Vraag stellen", "Ask a question", "Hacer una consulta", "Задать вопрос"),
  all: l("Alle sets", "All kits", "Todos los juegos", "Все комплекты"),
} satisfies Record<string, L>;
export type KitTexts = Record<keyof typeof T, string>;
export const kitTexts = (lang: Locale) => Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[lang]])) as KitTexts;
