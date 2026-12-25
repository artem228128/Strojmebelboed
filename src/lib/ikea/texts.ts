import type { Locale } from "@/i18n/dict";
import type { FrontPart, Opening, RowStatus, RowWhy, Series } from "./model";

type L = Record<Locale, string>;
const l = (nl: string, en: string, es: string, ru: string): L => ({ nl, en, es, ru });

export const SERIES_NAME: Record<Series, string> = { metod: "METOD", pax: "PAX", besta: "BESTÅ" };
const PART: Record<FrontPart, L> = {
  door: l("Deur", "Door", "Puerta", "Дверь"),
  drawer: l("Ladefront", "Drawer front", "Frente de cajón", "Фасад ящика"),
  panel: l("Zijpaneel", "Side panel", "Panel lateral", "Боковина"),
  filler: l("Passtuk", "Filler", "Remate", "Добор"),
  plinth: l("Plint", "Plinth", "Zócalo", "Цоколь"),
  top: l("Bovenblad", "Top panel", "Tapa", "Крышка"),
};
const OPENING: Record<Opening, L> = {
  handle: l("Met greep", "With handle", "Con tirador", "С ручкой"),
  push: l("Druk om te openen", "Push to open", "Apertura por presión", "Открывание нажатием"),
};
const SIDE = { left: l("Scharnier links", "Hinges left", "Bisagra izquierda", "Петли слева"), right: l("Scharnier rechts", "Hinges right", "Bisagra derecha", "Петли справа") };
const SIDE_SHORT = { left: l("Links", "Left", "Izquierda", "Слева"), right: l("Rechts", "Right", "Derecha", "Справа") };
const STATUS: Record<RowStatus, L> = {
  ready: l("Klaar", "Ready", "Listo", "Готово"),
  check: l("Controle", "To check", "Por revisar", "На проверке"),
  manual: l("Op tekening", "By drawing", "Con plano", "По чертежу"),
};
const WHY: Record<Exclude<RowWhy, null>, L> = {
  reference: l("Maat en boring bekend.", "Size and drilling known.", "Medida y taladrado conocidos.", "Размер и присадка известны."),
  noReference: l("Wij controleren maat en boring.", "We check the size and drilling.", "Comprobamos medida y taladrado.", "Проверим размер и присадку."),
  ambiguous: l("Er passen meerdere uitvoeringen. Wij kijken welke u hebt.", "Several versions fit. We find out which one you have.", "Encajan varias versiones. Comprobamos cuál tiene.", "Подходит несколько вариантов. Уточним, какой у вас."),
  size: l("Afwijkende maat: wij maken een tekening en een prijs.", "Special size: we make a drawing and a price.", "Medida especial: hacemos un plano y un precio.", "Нестандартный размер: сделаем чертёж и цену."),
  tooBig: l("Groter dan de plaat: wij zoeken een oplossing met u.", "Larger than the board: we find a solution with you.", "Mayor que el tablero: buscamos una solución con usted.", "Больше листа: подберём решение вместе с вами."),
};
const UI = {
  title: l("Stel uw lijst samen", "Put your list together", "Haga su lista", "Соберите список фасадов"),
  lead: l("Voeg fronten en panelen toe zoals ze op uw plan staan. U ziet meteen een richtprijs.", "Add fronts and panels as they are on your plan. You see an estimate straight away.", "Añada frentes y paneles según su plano. Verá al instante un precio orientativo.", "Добавьте фасады и панели как на вашем плане. Ориентир цены появится сразу."),
  havePlan: l("Ik stuur liever mijn plan", "I'd rather send my plan", "Prefiero enviar mi plano", "Лучше отправлю план"),
  add: l("Onderdeel toevoegen", "Add a piece", "Añadir pieza", "Добавить деталь"),
  series: l("Serie", "Series", "Serie", "Серия"),
  part: l("Onderdeel", "Piece", "Pieza", "Деталь"),
  size: l("Maat, b × h", "Size, w × h", "Medida, an. × al.", "Размер, ш × в"),
  other: l("Andere maat", "Other size", "Otra medida", "Другой размер"),
  w: l("Breedte, mm", "Width, mm", "Ancho, mm", "Ширина, мм"),
  h: l("Hoogte, mm", "Height, mm", "Alto, mm", "Высота, мм"),
  side: l("Scharnieren", "Hinges", "Bisagras", "Петли"),
  opening: l("Openen", "Opening", "Apertura", "Открывание"),
  code: l("Kast of positie op het plan", "Cabinet or place on the plan", "Mueble o posición en el plano", "Шкаф или место на плане"),
  qty: l("Aantal", "Quantity", "Cantidad", "Количество"),
  copy: l("Kopiëren", "Copy", "Copiar", "Копировать"),
  remove: l("Verwijderen", "Remove", "Quitar", "Удалить"),
  decor: l("Decor", "Decor", "Decorado", "Декор"),
  estimate: l("Richtprijs", "Estimate", "Precio orientativo", "Ориентир цены"),
  noPrice: l("Voor deze lijst is nog geen prijs te geven. Stuur hem op, dan rekenen wij hem uit.", "This list can't be priced yet. Send it and we work it out.", "Esta lista aún no se puede calcular. Envíela y la calculamos.", "Для этого списка цену пока не посчитать. Отправьте его, и мы рассчитаем."),
  failed: l("De prijs laden is niet gelukt. De lijst kunt u wel versturen.", "The price could not be loaded. You can still send the list.", "No se pudo cargar el precio. Aun así puede enviar la lista.", "Не удалось загрузить цену. Список всё равно можно отправить."),
  who: l("Wie levert wat", "Who supplies what", "Quién suministra qué", "Кто что поставляет"),
  you: l("U koopt bij IKEA", "You buy from IKEA", "Usted compra en IKEA", "Вы покупаете в IKEA"),
  youText: l("Kasten zonder fronten, scharnieren, lades en geleiders.", "Frames without fronts, hinges, drawers and runners.", "Muebles sin frentes, bisagras, cajones y guías.", "Каркасы без фасадов, петли, ящики и направляющие."),
  we: l("Wij leveren", "We supply", "Nosotros suministramos", "Поставляем мы"),
  clarify: l("Nog te bekijken", "Still to check", "Por aclarar", "Нужно уточнить"),
  toForm: l("Verder met deze lijst", "Continue with this list", "Continuar con esta lista", "Продолжить с этим списком"),
  attached: l("Uw lijst gaat mee: {n} st.", "Your list is included: {n} pcs.", "Se incluye su lista: {n} ud.", "Список приложен: {n} шт."),
  edit: l("Aanpassen", "Edit", "Editar", "Изменить"),
  max: l("Voor grotere projecten kunt u beter een plan sturen.", "For larger projects it is easier to send a plan.", "Para proyectos mayores es mejor enviar un plano.", "Для большого проекта удобнее отправить план."),
  workshop: l("Voor de werkplaats", "For the workshop", "Para el taller", "Для мастерской"),
} satisfies Record<string, L>;

const pick = <K extends string>(m: Record<K, L>, lang: Locale) => Object.fromEntries((Object.entries(m) as [K, L][]).map(([k, v]) => [k, v[lang]])) as Record<K, string>;
export const ikeaTexts = (lang: Locale) => ({ ui: pick(UI, lang), part: pick(PART, lang), opening: pick(OPENING, lang), side: pick(SIDE, lang), sideShort: pick(SIDE_SHORT, lang), status: pick(STATUS, lang), why: pick(WHY, lang) });
export type IkeaTexts = ReturnType<typeof ikeaTexts>;
