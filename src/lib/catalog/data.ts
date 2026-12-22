// Demo materials & hardware catalogue, structured like the supplier (VIYAR) catalogue:
// 16 sections → subcategories → products. In production this module is replaced by the
// supplier feed sync (ids, prices, stock, photos); prices here are demo values in EUR incl. VAT.
import type { Locale } from "@/i18n/dict";
import { DECORS } from "@/lib/configurator/catalog";
import { PRICING } from "@/lib/configurator/pricing.server";

export type L = Record<Locale, string>;
const l = (en: string, nl: string, es: string, ru: string): L => ({ en, nl, es, ru });

export type Unit = "sheet" | "pc" | "m" | "m2" | "set" | "pack";
export type Visual = "board" | "hinge" | "runner" | "handle" | "profile" | "leg" | "lift" | "fixing" | "rail" | "glass" | "led" | "sink" | "tool" | "floor" | "service" | "box" | "chair" | "metal";

export interface Sub { id: string; name: L }
export interface Section { id: string; name: L; visual: Visual; subs: Sub[] }

export interface Product {
  sku: string;
  section: string;
  sub: string;
  name: L;
  brand: string;
  price: number; // EUR incl. VAT per unit
  unit: Unit;
  stock: number; // pieces / units available in NL warehouse
  visual: Visual;
  color?: string; // swatch colour for boards, edges, fronts
  plain?: boolean; // uni colour (no grain)
  decorId?: string; // links to the configurator decor
  popularity: number;
  specs: [SpecKey, string | number][];
}

export type SpecKey = "code" | "brand" | "length" | "width" | "thickness" | "area" | "decor" | "texture" | "emission" | "material" | "finish" | "load" | "angle" | "extension" | "size" | "power" | "colorTemp" | "country" | "moisture" | "weight";

export const SECTIONS: Section[] = [
  { id: "boards", visual: "board", name: l("Board materials", "Plaatmateriaal", "Tableros", "Плитные материалы"), subs: [
    { id: "chipboard", name: l("Melamine chipboard", "Gemelamineerde spaanplaat", "Aglomerado melamínico", "ЛДСП") },
    { id: "mdf", name: l("MDF boards", "MDF-platen", "Tableros MDF", "МДФ-плита") },
    { id: "hdf", name: l("HDF / hardboard", "HDF / hardboard", "HDF / tablero duro", "ХДФ / ДВП") },
    { id: "plywood", name: l("Plywood", "Multiplex", "Contrachapado", "Фанера") },
    { id: "veneer", name: l("Veneered boards", "Gefineerde platen", "Tableros chapados", "Шпонированные плиты") },
    { id: "hpl", name: l("HPL laminate", "HPL-laminaat", "Laminado HPL", "Пластик HPL") },
  ] },
  { id: "hardware", visual: "hinge", name: l("Furniture hardware", "Meubelbeslag", "Herrajes", "Мебельная фурнитура"), subs: [
    { id: "hinges", name: l("Hinges & push-to-open", "Scharnieren & push-to-open", "Bisagras y push-to-open", "Петли и push to open") },
    { id: "runners", name: l("Drawer runners", "Ladegeleiders", "Guías de cajón", "Выдвижные механизмы") },
    { id: "handles", name: l("Handles & hooks", "Grepen & haken", "Tiradores y ganchos", "Ручки и крючки") },
    { id: "gola", name: l("Handle profiles, Gola", "Greepprofielen, Gola", "Perfiles tirador, Gola", "Ручки-профили, Gola") },
    { id: "lifts", name: l("Lift systems", "Klepsystemen", "Elevables", "Подъёмники") },
    { id: "legs", name: l("Legs & plinths", "Poten & plinten", "Patas y zócalos", "Ножки и цоколи") },
    { id: "fixings", name: l("Connectors & fixings", "Verbinders & bevestiging", "Uniones y fijaciones", "Крепёж и стяжки") },
    { id: "wardrobe", name: l("Wardrobe fittings", "Kastinrichting", "Interior de armario", "Гардеробное наполнение") },
  ] },
  { id: "worktops", visual: "board", name: l("Worktops & wall panels", "Werkbladen & wandpanelen", "Encimeras y paneles", "Столешницы и стеновые панели"), subs: [
    { id: "worktop", name: l("Laminate worktops", "Gelamineerde werkbladen", "Encimeras laminadas", "Столешницы ДСП") },
    { id: "compact", name: l("Compact worktops", "Compactwerkbladen", "Encimeras compactas", "Компакт-плита") },
    { id: "solid", name: l("Solid wood worktops", "Massief houten werkbladen", "Encimeras de madera maciza", "Столешницы из массива") },
    { id: "panels", name: l("Wall panels", "Wandpanelen", "Paneles de pared", "Стеновые панели") },
  ] },
  { id: "fronts", visual: "board", name: l("Fronts", "Fronten", "Frentes", "Фасады"), subs: [
    { id: "painted", name: l("Painted MDF fronts", "Gelakte MDF-fronten", "Frentes MDF lacados", "Фасады крашеные") },
    { id: "foil", name: l("Foil fronts", "Folie-fronten", "Frentes de film", "Фасады плёночные") },
    { id: "veneered", name: l("Veneered fronts", "Gefineerde fronten", "Frentes chapados", "Фасады шпонированные") },
    { id: "fenix", name: l("Fenix HPL fronts", "Fenix HPL-fronten", "Frentes Fenix HPL", "Фасады HPL Fenix") },
  ] },
  { id: "stone", visual: "board", name: l("Stone", "Steen", "Piedra", "Камень"), subs: [
    { id: "quartz", name: l("Quartz agglomerate", "Kwartscomposiet", "Aglomerado de cuarzo", "Кварцевый агломерат") },
    { id: "ceramic", name: l("Porcelain slabs", "Keramische platen", "Porcelánico", "Керамогранит") },
    { id: "marble", name: l("Natural marble", "Natuurlijk marmer", "Mármol natural", "Натуральный мрамор") },
  ] },
  { id: "sliding", visual: "rail", name: l("Door & wardrobe systems", "Deur- & kastsystemen", "Sistemas de puertas y armarios", "Дверные и гардеробные системы"), subs: [
    { id: "slidingSys", name: l("Sliding wardrobe systems", "Schuifdeursystemen", "Sistemas correderos", "Раздвижные системы") },
    { id: "walkin", name: l("Walk-in wardrobe systems", "Inloopkastsystemen", "Vestidores", "Гардеробные системы") },
    { id: "partitions", name: l("Interior partitions", "Binnenwanden", "Tabiques interiores", "Межкомнатные перегородки") },
  ] },
  { id: "glass", visual: "glass", name: l("Glass & mirror", "Glas & spiegel", "Vidrio y espejo", "Стекло и зеркало"), subs: [
    { id: "mirror", name: l("Mirror", "Spiegel", "Espejo", "Зеркало") },
    { id: "glassSheet", name: l("Glass", "Glas", "Vidrio", "Стекло") },
    { id: "lacobel", name: l("Lacquered glass", "Gelakt glas", "Vidrio lacado", "Крашеное стекло") },
  ] },
  { id: "edges", visual: "profile", name: l("Edging & laminates", "Kantenband & laminaat", "Cantos y laminados", "Кромки и пластики"), subs: [
    { id: "abs", name: l("ABS edging", "ABS-kantenband", "Canto ABS", "Кромка ABS") },
    { id: "laminate", name: l("Laminate sheets", "Laminaatplaten", "Láminas de laminado", "Пластик") },
  ] },
  { id: "furniture", visual: "chair", name: l("Furniture & interior", "Meubels & interieur", "Muebles e interiorismo", "Мебель и интерьерные решения"), subs: [
    { id: "tables", name: l("Tables & table frames", "Tafels & onderstellen", "Mesas y estructuras", "Столы и подстолья") },
    { id: "chairs", name: l("Chairs & stools", "Stoelen & krukken", "Sillas y taburetes", "Стулья и табуреты") },
    { id: "mirrors", name: l("Ready mirrors", "Kant-en-klare spiegels", "Espejos listos", "Готовые зеркала") },
  ] },
  { id: "lighting", visual: "led", name: l("Furniture lighting", "Meubelverlichting", "Iluminación de muebles", "Освещение для мебели"), subs: [
    { id: "ledProfile", name: l("LED profiles", "LED-profielen", "Perfiles LED", "Профили для LED-ленты") },
    { id: "ledStrip", name: l("LED strips", "LED-strips", "Tiras LED", "Светодиодные ленты") },
    { id: "drivers", name: l("Drivers & switches", "Drivers & schakelaars", "Fuentes e interruptores", "Блоки питания и выключатели") },
    { id: "lamps", name: l("Furniture lamps", "Meubellampen", "Lámparas para muebles", "Мебельные светильники") },
  ] },
  { id: "appliances", visual: "sink", name: l("Appliances & sanitary", "Apparatuur & sanitair", "Electrodomésticos y sanitarios", "Бытовая техника и сантехника"), subs: [
    { id: "sinks", name: l("Kitchen sinks", "Spoelbakken", "Fregaderos", "Кухонные мойки") },
    { id: "taps", name: l("Kitchen taps", "Keukenkranen", "Grifos de cocina", "Смесители") },
    { id: "hoods", name: l("Cooker hoods", "Afzuigkappen", "Campanas", "Вытяжки") },
  ] },
  { id: "metal", visual: "metal", name: l("Metal products", "Metalen producten", "Productos de metal", "Изделия из металла"), subs: [
    { id: "frames", name: l("Steel frames", "Stalen frames", "Estructuras de acero", "Металлокаркасы") },
    { id: "shelfBrackets", name: l("Shelf brackets", "Plankdragers", "Soportes de estante", "Кронштейны для полок") },
  ] },
  { id: "flooring", visual: "floor", name: l("Flooring", "Vloeren", "Suelos", "Покрытие пола"), subs: [
    { id: "laminateFloor", name: l("Laminate flooring", "Laminaatvloer", "Suelo laminado", "Ламинат") },
    { id: "skirting", name: l("Skirting & accessories", "Plinten & toebehoren", "Rodapiés y accesorios", "Плинтусы и комплектующие") },
  ] },
  { id: "tools", visual: "tool", name: l("Tools & consumables", "Gereedschap & verbruik", "Herramientas y consumibles", "Инструменты и расходники"), subs: [
    { id: "jigs", name: l("Jigs & templates", "Mallen & sjablonen", "Plantillas", "Шаблоны и кондукторы") },
    { id: "consumables", name: l("Consumables", "Verbruiksmateriaal", "Consumibles", "Расходные материалы") },
    { id: "cleaning", name: l("Cleaning & care", "Reiniging & onderhoud", "Limpieza y cuidado", "Средства ухода") },
  ] },
  { id: "samples", visual: "box", name: l("Samples & catalogues", "Stalen & catalogi", "Muestras y catálogos", "Образцы и каталоги"), subs: [
    { id: "sampleSets", name: l("Decor sample sets", "Decorstalen", "Muestrarios de acabados", "Наборы образцов декоров") },
  ] },
  { id: "services", visual: "service", name: l("Production services", "Productiediensten", "Servicios de producción", "Производственные услуги"), subs: [
    { id: "cutting", name: l("Cutting", "Zagen op maat", "Corte", "Порезка") },
    { id: "edging", name: l("Edge banding", "Kantenlijmen", "Canteado", "Поклейка кромки") },
    { id: "drilling", name: l("Drilling & CNC", "Boren & CNC", "Taladrado y CNC", "Сверление и фрезеровка") },
    { id: "packing", name: l("Packing & delivery", "Verpakken & bezorgen", "Embalaje y entrega", "Упаковка и доставка") },
  ] },
];

// ---------- product generation ----------
const products: Product[] = [];
let seq = 10400;
const add = (p: Omit<Product, "sku" | "popularity" | "specs"> & { specs?: [SpecKey, string | number][] }) => {
  const sku = String(seq++);
  products.push({ ...p, sku, popularity: (seq * 7919) % 100, specs: [["code", sku], ["brand", p.brand], ...(p.specs ?? [])] });
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const SHEET = { L: 2800, W: 2070 };
const sheetArea = (SHEET.L * SHEET.W) / 1e6;
const grainy = (code: string) => !/^(U|W|MDF)/.test(code);

// Melamine chipboard: every board decor in 10/16/18/25 mm
for (const d of DECORS.filter((x) => x.usage.includes("body"))) {
  for (const th of [10, 16, 18, 25]) {
    const perM2 = d.pricePerM2 * (th / 18) * (th === 25 ? 1.2 : 1);
    add({
      section: "boards", sub: "chipboard", brand: "Egger", unit: "sheet", visual: "board", color: d.color, plain: !grainy(d.supplierCode), decorId: d.id,
      name: l(`Chipboard ${d.supplierCode} ${d.name} ${SHEET.L}×${SHEET.W}×${th} mm`, `Spaanplaat ${d.supplierCode} ${d.name} ${SHEET.L}×${SHEET.W}×${th} mm`, `Aglomerado ${d.supplierCode} ${d.name} ${SHEET.L}×${SHEET.W}×${th} mm`, `ЛДСП ${d.supplierCode} ${d.name} ${SHEET.L}×${SHEET.W}×${th} мм`),
      price: r2(perM2 * sheetArea * (1 + PRICING.vat)), stock: (th * 13 + d.pricePerM2) % 60,
      specs: [["length", SHEET.L], ["width", SHEET.W], ["thickness", th], ["area", r2(sheetArea)], ["decor", d.supplierCode], ["texture", d.supplierCode.split(" ")[1] ?? "—"], ["emission", "E1 / CARB2"], ["moisture", th >= 18 ? "P3" : "P2"], ["weight", r2(sheetArea * th * 0.66)], ["country", "AT / DE"]],
    });
  }
}
for (const [th, p] of [[10, 41], [16, 58], [19, 66], [22, 79]] as const)
  add({ section: "boards", sub: "mdf", brand: "Kronospan", unit: "sheet", visual: "board", color: "#c7a982", plain: true, name: l(`Raw MDF ${SHEET.L}×${SHEET.W}×${th} mm`, `MDF ruw ${SHEET.L}×${SHEET.W}×${th} mm`, `MDF crudo ${SHEET.L}×${SHEET.W}×${th} mm`, `МДФ шлифованная ${SHEET.L}×${SHEET.W}×${th} мм`), price: p, stock: 40 - th, specs: [["length", SHEET.L], ["width", SHEET.W], ["thickness", th], ["area", r2(sheetArea)], ["emission", "E1"], ["country", "PL"]] });
for (const [c, n] of [["#f2f1ec", "White"], ["#3a3a3c", "Black"]] as const)
  add({ section: "boards", sub: "hdf", brand: "Kronospan", unit: "sheet", visual: "board", color: c, plain: true, name: l(`HDF back panel ${n} 2800×2070×3 mm`, `HDF achterwand ${n} 2800×2070×3 mm`, `HDF trasera ${n} 2800×2070×3 mm`, `ХДФ ${n} 2800×2070×3 мм`), price: 21.4, stock: 85, specs: [["length", 2800], ["width", 2070], ["thickness", 3], ["area", r2(sheetArea)], ["emission", "E1"]] });
for (const [th, p] of [[12, 64], [18, 89]] as const)
  add({ section: "boards", sub: "plywood", brand: "Riga Wood", unit: "sheet", visual: "board", color: "#d8b98d", name: l(`Birch plywood BB/CP 2500×1250×${th} mm`, `Berken multiplex BB/CP 2500×1250×${th} mm`, `Contrachapado abedul BB/CP 2500×1250×${th} mm`, `Фанера берёзовая BB/CP 2500×1250×${th} мм`), price: p, stock: 22, specs: [["length", 2500], ["width", 1250], ["thickness", th], ["area", 3.13], ["material", "Birch"], ["country", "LV"]] });
for (const [c, n, p] of [["#a8794c", "Oak", 186], ["#6b4a33", "Walnut", 248]] as const)
  add({ section: "boards", sub: "veneer", brand: "Decospan", unit: "sheet", visual: "board", color: c, name: l(`${n} veneered MDF 2800×2070×19 mm`, `${n} gefineerd MDF 2800×2070×19 mm`, `MDF chapado ${n} 2800×2070×19 mm`, `МДФ шпонированная ${n} 2800×2070×19 мм`), price: p, stock: 9, specs: [["length", 2800], ["width", 2070], ["thickness", 19], ["area", r2(sheetArea)], ["finish", "Natural veneer"], ["country", "BE"]] });
for (const [c, n] of [["#f0eee8", "Bianco Kos"], ["#2d2d2f", "Nero Ingo"], ["#8c8f86", "Verde Comodoro"]] as const)
  add({ section: "boards", sub: "hpl", brand: "Fenix", unit: "sheet", visual: "board", color: c, plain: true, name: l(`HPL Fenix ${n} 3050×1300×0.9 mm`, `HPL Fenix ${n} 3050×1300×0,9 mm`, `HPL Fenix ${n} 3050×1300×0,9 mm`, `HPL Fenix ${n} 3050×1300×0,9 мм`), price: 164, stock: 6, specs: [["length", 3050], ["width", 1300], ["thickness", 0.9], ["finish", "Super matt, anti-fingerprint"], ["country", "IT"]] });

// Hardware
const hw = (sub: string, visual: Visual, brand: string, unit: Unit, price: number, name: L, specs: [SpecKey, string | number][] = []) =>
  add({ section: "hardware", sub, visual, brand, unit, price, stock: Math.round(price * 37) % 400 + 12, name, specs });
hw("hinges", "hinge", "Blum", "pc", 4.1, l("Concealed hinge 110°, soft-close, overlay", "Potscharnier 110°, soft-close, opliggend", "Bisagra cazoleta 110°, cierre suave", "Петля накладная 110°, с доводчиком"), [["angle", "110°"], ["material", "Steel, nickel"]]);
hw("hinges", "hinge", "Blum", "pc", 4.6, l("Concealed hinge 110°, soft-close, inset", "Potscharnier 110°, soft-close, inliggend", "Bisagra 110°, cierre suave, interior", "Петля вкладная 110°, с доводчиком"), [["angle", "110°"]]);
hw("hinges", "hinge", "Blum", "pc", 9.6, l("Push-to-open unit TIP-ON, long", "Push-to-open TIP-ON, lang", "Push-to-open TIP-ON, largo", "Толкатель TIP-ON, длинный"), [["material", "Plastic, grey"]]);
hw("hinges", "hinge", "Hettich", "pc", 7.9, l("Wide-angle hinge 165°, soft-close", "Groothoekscharnier 165°, soft-close", "Bisagra 165°, cierre suave", "Петля 165°, с доводчиком"), [["angle", "165°"]]);
for (const len of [350, 450, 500, 550])
  hw("runners", "runner", "Blum", "set", 21 + len / 50, l(`Full-extension runners ${len} mm, soft-close`, `Volledig uittrekbare geleiders ${len} mm, soft-close`, `Guías extracción total ${len} mm, cierre suave`, `Направляющие полного выдвижения ${len} мм, с доводчиком`), [["length", len], ["extension", "100%"], ["load", "30 kg"]]);
hw("runners", "runner", "Blum", "set", 58, l("Drawer system box 500 mm, anthracite", "Ladesysteem 500 mm, antraciet", "Sistema de cajón 500 mm, antracita", "Система ящика 500 мм, антрацит"), [["length", 500], ["load", "40 kg"]]);
for (const [name, p, sz] of [[l("Bar handle 160 mm, brushed steel", "Staafgreep 160 mm, geborsteld staal", "Tirador barra 160 mm, acero cepillado", "Ручка-рейлинг 160 мм, сталь"), 7.8, "160 mm"], [l("Bar handle 320 mm, matt black", "Staafgreep 320 mm, mat zwart", "Tirador barra 320 mm, negro mate", "Ручка-рейлинг 320 мм, чёрная"), 11.5, "320 mm"], [l("Knob Ø30, matt black", "Knop Ø30, mat zwart", "Pomo Ø30, negro mate", "Ручка-кнопка Ø30, чёрная"), 4.9, "Ø30 mm"], [l("Leather pull 120 mm, cognac", "Leren greep 120 mm, cognac", "Tirador de cuero 120 mm, coñac", "Ручка кожаная 120 мм, коньяк"), 13.2, "120 mm"], [l("Wardrobe hook, brass", "Kledinghaak, messing", "Colgador, latón", "Крючок, латунь"), 6.4, "60 mm"]] as const)
  hw("handles", "handle", "Viefe", "pc", p, name, [["size", sz]]);
for (const [c, p] of [["Alu", 14.5], ["Black", 16.9]] as const)
  hw("gola", "profile", "Gola", "m", p, l(`Gola profile horizontal, ${c} (per metre)`, `Gola-profiel horizontaal, ${c} (per meter)`, `Perfil Gola horizontal, ${c} (por metro)`, `Профиль Gola горизонтальный, ${c} (за метр)`), [["material", "Aluminium"], ["length", 4100]]);
hw("lifts", "lift", "Blum", "set", 96, l("Lift-up system AVENTOS HK-S", "Klepsysteem AVENTOS HK-S", "Sistema elevable AVENTOS HK-S", "Подъёмник AVENTOS HK-S"), [["load", "1–3 kg front"]]);
hw("lifts", "lift", "Blum", "set", 184, l("Bi-fold lift system AVENTOS HF", "Vouwklep AVENTOS HF", "Elevable plegable AVENTOS HF", "Подъёмник складной AVENTOS HF"), [["size", "H 480–1040 mm"]]);
hw("legs", "leg", "Hettich", "pc", 1.7, l("Adjustable plinth leg 100 mm", "Verstelbare sokkelpoot 100 mm", "Pata de zócalo regulable 100 mm", "Опора регулируемая 100 мм"), [["size", "100–120 mm"]]);
hw("legs", "leg", "Hettich", "m", 9.8, l("Plinth panel aluminium 100 mm (per metre)", "Plint aluminium 100 mm (per meter)", "Zócalo aluminio 100 mm (por metro)", "Цоколь алюминиевый 100 мм (за метр)"), [["size", "100 mm"]]);
hw("legs", "leg", "Viefe", "pc", 18.5, l("Furniture leg steel 150 mm, black", "Meubelpoot staal 150 mm, zwart", "Pata de acero 150 mm, negra", "Ножка мебельная 150 мм, чёрная"), [["size", "150 mm"]]);
hw("fixings", "fixing", "Häfele", "pack", 0.9, l("Confirmat screw 7×50 (10 pcs)", "Confirmat-schroef 7×50 (10 st.)", "Tornillo confirmat 7×50 (10 uds)", "Конфирмат 7×50 (10 шт.)"));
hw("fixings", "fixing", "Häfele", "pack", 2.4, l("Cam connector Minifix 15 (10 pcs)", "Excenterverbinder Minifix 15 (10 st.)", "Excéntrica Minifix 15 (10 uds)", "Эксцентрик Minifix 15 (10 шт.)"));
hw("fixings", "fixing", "Häfele", "pack", 0.6, l("Shelf support pin 5 mm (4 pcs)", "Plankdrager 5 mm (4 st.)", "Soporte de estante 5 mm (4 uds)", "Полкодержатель 5 мм (4 шт.)"));
hw("wardrobe", "rail", "Häfele", "m", 6.2, l("Oval wardrobe rail with holders (per metre)", "Ovale kledingroede met steunen (per meter)", "Barra de armario oval con soportes (por metro)", "Штанга овальная с держателями (за метр)"), [["material", "Aluminium"]]);
hw("wardrobe", "rail", "Häfele", "pc", 74, l("Pull-down wardrobe lift 830–1150 mm", "Kledinglift 830–1150 mm", "Pantógrafo 830–1150 mm", "Пантограф 830–1150 мм"), [["load", "12 kg"]]);
hw("wardrobe", "rail", "Kesseböhmer", "pc", 39, l("Pull-out trouser rack 600 mm", "Uittrekbaar broekenrek 600 mm", "Pantalonero extraíble 600 mm", "Брючница выдвижная 600 мм"), [["size", "600 mm"]]);

// Worktops
for (const d of DECORS.filter((x) => ["oak-halifax", "walnut-lincoln", "graphite-u961", "white-w980"].includes(x.id)))
  add({ section: "worktops", sub: "worktop", brand: "Egger", unit: "pc", visual: "board", color: d.color, plain: !grainy(d.supplierCode), name: l(`Worktop ${d.name} 4100×600×38 mm`, `Werkblad ${d.name} 4100×600×38 mm`, `Encimera ${d.name} 4100×600×38 mm`, `Столешница ${d.name} 4100×600×38 мм`), price: 189 + d.pricePerM2, stock: 14, specs: [["length", 4100], ["width", 600], ["thickness", 38], ["decor", d.supplierCode], ["moisture", "P3"]] });
add({ section: "worktops", sub: "compact", brand: "Fundermax", unit: "pc", visual: "board", color: "#2b2b2c", plain: true, name: l("Compact worktop black core 4100×650×12 mm", "Compactwerkblad zwarte kern 4100×650×12 mm", "Encimera compacta núcleo negro 4100×650×12 mm", "Компакт-плита чёрное ядро 4100×650×12 мм"), price: 612, stock: 4, specs: [["length", 4100], ["width", 650], ["thickness", 12]] });
add({ section: "worktops", sub: "solid", brand: "Strojmebelboed Select", unit: "pc", visual: "board", color: "#b88654", name: l("Solid oak worktop 3000×640×40 mm, oiled", "Massief eiken werkblad 3000×640×40 mm, geolied", "Encimera roble macizo 3000×640×40 mm, aceitada", "Столешница массив дуба 3000×640×40 мм, масло"), price: 540, stock: 3, specs: [["length", 3000], ["width", 640], ["thickness", 40], ["material", "Oak, finger-jointed"]] });
add({ section: "worktops", sub: "panels", brand: "Egger", unit: "pc", visual: "board", color: "#e9e4da", plain: true, name: l("Wall panel stone look 4100×640×8 mm", "Wandpaneel steenlook 4100×640×8 mm", "Panel de pared efecto piedra 4100×640×8 mm", "Стеновая панель под камень 4100×640×8 мм"), price: 118, stock: 11, specs: [["length", 4100], ["width", 640], ["thickness", 8]] });

// Fronts (per m²)
for (const [sub, d, p, fin] of [["painted", "#ece4d2", 118, "RAL 1013, matt"], ["painted", "#8d9a83", 124, "NCS S 4010-G30Y, matt"], ["foil", "#c9beae", 72, "PVC foil, matt"], ["veneered", "#a8794c", 142, "Oak veneer, lacquered"], ["fenix", "#2d2d2f", 168, "Fenix NTM, super matt"]] as const)
  add({ section: "fronts", sub, brand: "Strojmebelboed Workshop", unit: "m2", visual: "board", color: d, plain: sub !== "veneered", name: l(`Made-to-measure front, ${fin}`, `Front op maat, ${fin}`, `Frente a medida, ${fin}`, `Фасад на заказ, ${fin}`), price: p, stock: 999, specs: [["thickness", 19], ["finish", fin], ["size", "max 2700×1200 mm"]] });

// Stone
for (const [sub, c, n, p] of [["quartz", "#ecebe7", "Quartz Calacatta 20 mm", 389], ["quartz", "#3b3a38", "Quartz Anthracite 20 mm", 349], ["ceramic", "#d9d4cc", "Porcelain Travertino 12 mm", 296], ["marble", "#f1efea", "Marble Carrara 20 mm", 452]] as const)
  add({ section: "stone", sub, brand: "Strojmebelboed Stone", unit: "m2", visual: "board", color: c, plain: true, name: l(`${n} (per m²)`, `${n} (per m²)`, `${n} (por m²)`, `${n} (за м²)`), price: p, stock: 30, specs: [["thickness", parseInt(n.split(" ").at(-2)!)], ["material", n.split(" ")[0]]] });

// Door & wardrobe systems
add({ section: "sliding", sub: "slidingSys", brand: "Hettich", unit: "set", visual: "rail", price: 238, stock: 17, name: l("Sliding door system for 2 doors, top-running, 2 m", "Schuifdeursysteem 2 deuren, bovenloop, 2 m", "Sistema corredero 2 puertas, colgado, 2 m", "Раздвижная система на 2 двери, верхняя опора, 2 м"), specs: [["load", "50 kg / door"], ["length", 2000]] });
add({ section: "sliding", sub: "slidingSys", brand: "Hettich", unit: "set", visual: "rail", price: 312, stock: 8, name: l("Sliding door system for 3 doors, soft-close, 3 m", "Schuifdeursysteem 3 deuren, soft-close, 3 m", "Sistema corredero 3 puertas, cierre suave, 3 m", "Раздвижная система на 3 двери, доводчики, 3 м"), specs: [["load", "50 kg / door"], ["length", 3000]] });
add({ section: "sliding", sub: "walkin", brand: "Element System", unit: "set", visual: "rail", price: 429, stock: 5, name: l("Walk-in wardrobe kit 2 m, anthracite", "Inloopkastset 2 m, antraciet", "Kit vestidor 2 m, antracita", "Комплект гардеробной 2 м, антрацит"), specs: [["size", "2000 × 2400 mm"]] });
add({ section: "sliding", sub: "partitions", brand: "Strojmebelboed Workshop", unit: "m2", visual: "glass", price: 286, stock: 999, name: l("Aluminium glass partition, black frame", "Aluminium glazen wand, zwart kader", "Tabique de vidrio, marco negro", "Перегородка алюминий/стекло, чёрный профиль"), specs: [["material", "Aluminium + glass 6 mm"]] });

// Glass & mirror
for (const [sub, c, n, p, th] of [["mirror", "#dfe6e8", "Mirror silver", 46, 4], ["mirror", "#b9a585", "Mirror bronze", 68, 4], ["glassSheet", "#e8efee", "Clear glass", 39, 4], ["glassSheet", "#dfe9e6", "Satin glass", 52, 4], ["lacobel", "#f1f0ec", "Lacquered glass white", 74, 4], ["lacobel", "#262626", "Lacquered glass black", 74, 4]] as const)
  add({ section: "glass", sub, brand: "AGC", unit: "m2", visual: "glass", color: c, plain: true, name: l(`${n} ${th} mm, cut to size (per m²)`, `${n} ${th} mm, op maat (per m²)`, `${n} ${th} mm, a medida (por m²)`, `${n} ${th} мм, порезка в размер (за м²)`), price: p, stock: 999, specs: [["thickness", th], ["size", "max 3210×2250 mm"]] });

// Edging & laminate
for (const d of DECORS.filter((x) => x.usage.includes("body")))
  for (const [th, p] of [[0.8, 0.45], [2, 0.9]] as const)
    add({ section: "edges", sub: "abs", brand: "Rehau", unit: "m", visual: "profile", color: d.color, plain: !grainy(d.supplierCode), decorId: d.id, name: l(`ABS edging ${d.supplierCode} ${d.name} 22×${th} mm`, `ABS-kant ${d.supplierCode} ${d.name} 22×${th} mm`, `Canto ABS ${d.supplierCode} ${d.name} 22×${th} mm`, `Кромка ABS ${d.supplierCode} ${d.name} 22×${th} мм`), price: p, stock: 900, specs: [["width", 22], ["thickness", th], ["decor", d.supplierCode]] });
add({ section: "edges", sub: "laminate", brand: "Egger", unit: "sheet", visual: "board", color: "#f2f1ec", plain: true, name: l("HPL laminate W980 2800×2070×0.8 mm", "HPL-laminaat W980 2800×2070×0,8 mm", "Laminado HPL W980 2800×2070×0,8 mm", "Пластик HPL W980 2800×2070×0,8 мм"), price: 58, stock: 12, specs: [["thickness", 0.8]] });

// Furniture & interior
add({ section: "furniture", sub: "tables", brand: "Strojmebelboed Select", unit: "pc", visual: "metal", price: 219, stock: 7, name: l("Table frame steel, black, 1400×700", "Tafelonderstel staal, zwart, 1400×700", "Estructura de mesa acero, negra, 1400×700", "Подстолье металл, чёрное, 1400×700"), specs: [["size", "1400×700×720 mm"]] });
add({ section: "furniture", sub: "chairs", brand: "Strojmebelboed Select", unit: "pc", visual: "chair", price: 149, stock: 18, name: l("Dining chair oak, upholstered seat", "Eetkamerstoel eiken, gestoffeerde zitting", "Silla de comedor roble, asiento tapizado", "Стул обеденный дуб, мягкое сиденье"), specs: [["material", "Oak, fabric"]] });
add({ section: "furniture", sub: "mirrors", brand: "Strojmebelboed Select", unit: "pc", visual: "glass", price: 189, stock: 6, name: l("Round mirror Ø800, oak frame", "Ronde spiegel Ø800, eiken lijst", "Espejo redondo Ø800, marco roble", "Зеркало круглое Ø800, рама дуб"), specs: [["size", "Ø800 mm"]] });

// Lighting
for (const [sub, n, p, unit, specs] of [
  ["ledProfile", l("LED profile surface 2 m with opal diffuser", "LED-profiel opbouw 2 m met opaal kap", "Perfil LED superficie 2 m con difusor", "Профиль LED накладной 2 м с рассеивателем"), 19, "pc", [["length", 2000]]],
  ["ledProfile", l("LED profile recessed 2 m, black", "LED-profiel inbouw 2 m, zwart", "Perfil LED empotrado 2 m, negro", "Профиль LED врезной 2 м, чёрный"), 24, "pc", [["length", 2000]]],
  ["ledStrip", l("LED strip 24 V 9.6 W/m 3000 K (5 m)", "LED-strip 24 V 9,6 W/m 3000 K (5 m)", "Tira LED 24 V 9,6 W/m 3000 K (5 m)", "LED-лента 24 В 9,6 Вт/м 3000 K (5 м)"), 34, "pc", [["power", "9.6 W/m"], ["colorTemp", "3000 K"]]],
  ["ledStrip", l("LED strip 24 V 14 W/m 4000 K (5 m)", "LED-strip 24 V 14 W/m 4000 K (5 m)", "Tira LED 24 V 14 W/m 4000 K (5 m)", "LED-лента 24 В 14 Вт/м 4000 K (5 м)"), 42, "pc", [["power", "14 W/m"], ["colorTemp", "4000 K"]]],
  ["drivers", l("LED driver 24 V 60 W", "LED-driver 24 V 60 W", "Fuente LED 24 V 60 W", "Блок питания 24 В 60 Вт"), 29, "pc", [["power", "60 W"]]],
  ["drivers", l("Door sensor switch, hidden", "Deursensorschakelaar, verborgen", "Interruptor sensor de puerta", "Выключатель-датчик двери, скрытый"), 17, "pc", []],
  ["lamps", l("Spot light Ø58 recessed, 3000 K", "Spot Ø58 inbouw, 3000 K", "Foco empotrado Ø58, 3000 K", "Светильник врезной Ø58, 3000 K"), 22, "pc", [["colorTemp", "3000 K"]]],
] as const)
  add({ section: "lighting", sub, brand: "Loox", unit, visual: "led", price: p, stock: 120, name: n, specs: specs as unknown as [SpecKey, string | number][] });

// Appliances
add({ section: "appliances", sub: "sinks", brand: "Blanco", unit: "pc", visual: "sink", price: 329, stock: 5, name: l("Undermount sink stainless 500×400", "Onderbouw spoelbak RVS 500×400", "Fregadero bajo encimera inox 500×400", "Мойка подстольная нерж. 500×400"), specs: [["size", "500×400 mm"]] });
add({ section: "appliances", sub: "sinks", brand: "Blanco", unit: "pc", visual: "sink", price: 389, stock: 4, name: l("Granite sink 1 bowl, anthracite", "Granieten spoelbak 1 bak, antraciet", "Fregadero granito 1 seno, antracita", "Мойка гранитная, антрацит"), specs: [["size", "780×500 mm"]] });
add({ section: "appliances", sub: "taps", brand: "Grohe", unit: "pc", visual: "sink", price: 249, stock: 9, name: l("Kitchen tap with pull-out spray, matt black", "Keukenkraan met uittrekbare uitloop, mat zwart", "Grifo de cocina extraíble, negro mate", "Смеситель кухонный с выдвижной лейкой, чёрный"), specs: [] });
add({ section: "appliances", sub: "hoods", brand: "Bosch", unit: "pc", visual: "box", price: 469, stock: 3, name: l("Built-in cooker hood 60 cm", "Inbouw afzuigkap 60 cm", "Campana integrada 60 cm", "Вытяжка встраиваемая 60 см"), specs: [["size", "600 mm"]] });

// Metal
add({ section: "metal", sub: "frames", brand: "Strojmebelboed Workshop", unit: "pc", visual: "metal", price: 340, stock: 999, name: l("Made-to-measure steel shelving frame", "Stalen kastframe op maat", "Estructura de estantería de acero a medida", "Металлокаркас стеллажа на заказ"), specs: [["material", "Steel, powder coated"]] });
add({ section: "metal", sub: "shelfBrackets", brand: "Strojmebelboed Workshop", unit: "pc", visual: "metal", price: 14, stock: 300, name: l("Hidden shelf bracket 200 mm", "Onzichtbare plankdrager 200 mm", "Soporte oculto 200 mm", "Скрытый кронштейн 200 мм"), specs: [["load", "25 kg / pair"]] });

// Flooring
add({ section: "flooring", sub: "laminateFloor", brand: "Egger", unit: "m2", visual: "floor", color: "#b98a5c", price: 24.9, stock: 640, name: l("Laminate floor oak natural 8 mm, AC4", "Laminaat eiken naturel 8 mm, AC4", "Laminado roble natural 8 mm, AC4", "Ламинат дуб натуральный 8 мм, AC4"), specs: [["thickness", 8]] });
add({ section: "flooring", sub: "skirting", brand: "Egger", unit: "m", visual: "profile", color: "#f2f1ec", plain: true, price: 4.2, stock: 500, name: l("Skirting board MDF white 60 mm", "Plint MDF wit 60 mm", "Rodapié MDF blanco 60 mm", "Плинтус МДФ белый 60 мм"), specs: [["size", "60×16 mm"]] });

// Tools
add({ section: "tools", sub: "jigs", brand: "Wolfcraft", unit: "pc", visual: "tool", price: 39, stock: 25, name: l("Drilling jig for hinges Ø35", "Boormal voor scharnieren Ø35", "Plantilla para bisagras Ø35", "Кондуктор для петель Ø35"), specs: [] });
add({ section: "tools", sub: "consumables", brand: "Würth", unit: "pc", visual: "tool", price: 8.5, stock: 140, name: l("Wood glue D3, 750 g", "Houtlijm D3, 750 g", "Cola de madera D3, 750 g", "Клей ПВА D3, 750 г"), specs: [] });
add({ section: "tools", sub: "cleaning", brand: "Egger", unit: "pc", visual: "tool", price: 12.9, stock: 60, name: l("Surface cleaner for matt decors", "Reiniger voor matte decors", "Limpiador para acabados mate", "Очиститель для матовых поверхностей"), specs: [] });

// Samples
add({ section: "samples", sub: "sampleSets", brand: "Strojmebelboed", unit: "set", visual: "box", price: 0, stock: 999, name: l("Free decor sample set (9 samples)", "Gratis decorstalen (9 stalen)", "Muestrario gratuito (9 muestras)", "Бесплатный набор образцов (9 шт.)"), specs: [] });

// Services (from the configurator's pricing coefficients)
const svc = (sub: string, unit: Unit, price: number, name: L) => add({ section: "services", sub, brand: "Strojmebelboed Workshop", unit, visual: "service", price: r2(price), stock: 999, name });
svc("cutting", "m", PRICING.cutPerM * (1 + PRICING.vat), l("Panel cutting (per metre)", "Plaat zagen (per meter)", "Corte de tablero (por metro)", "Порезка плиты (за метр)"));
svc("edging", "m", PRICING.edgeServicePerM * (1 + PRICING.vat), l("Straight edge banding (per metre)", "Recht kantenlijmen (per meter)", "Canteado recto (por metro)", "Поклейка кромки прямолинейная (за метр)"));
svc("drilling", "pc", PRICING.drillPerPart * (1 + PRICING.vat), l("CNC drilling (per part)", "CNC-boren (per onderdeel)", "Taladrado CNC (por pieza)", "Присадка ЧПУ (за деталь)"));
svc("drilling", "m", 3.9, l("CNC milling (per metre)", "CNC-frezen (per meter)", "Fresado CNC (por metro)", "Фрезеровка ЧПУ (за метр)"));
svc("packing", "pc", PRICING.transportBase, l("Delivery in the Netherlands", "Bezorging in Nederland", "Entrega en los Países Bajos", "Доставка по Нидерландам"));

export const PRODUCTS = products;
export const productBySku = (sku: string) => products.find((p) => p.sku === sku);
export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id);
export const productsIn = (section: string) => products.filter((p) => p.section === section);
