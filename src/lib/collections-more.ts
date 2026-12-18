// More designer collections, written compactly: one row per design. The title and the description are
// written for each language; the three short points under them are made from the design itself.
import type { Locale } from "@/i18n/dict";
import type { Collection, Room } from "./collections";
import type { DoorType, FurnitureType, HandleType, Section } from "./configurator/types";

type Texts = Record<Locale, [title: string, text: string]>;
type Row = [
  id: string, name: string, room: Room, type: FurnitureType,
  w: number, h: number, d: number, sections: string,
  doors: DoorType, handle: HandleType, plinth: 0 | 1, led: 0 | 1,
  body: string, front: string, ground: string, t: Texts,
  kitchen?: { upper?: boolean; wing?: string },
];

/** "s5" shelves, "d3" drawers, "ds3.2" drawers + shelves, "r" rail, "rs1" rail + shelves, "o" open, "k" sink, "v" oven. */
function parse(spec: string): Section[] {
  return spec.split(",").map((p) => {
    const n = p.match(/\d+/g)?.map(Number) ?? [];
    if (p.startsWith("ds")) return { fill: "drawers_shelves", drawers: n[0] ?? 2, shelves: n[1] ?? 2 };
    if (p.startsWith("rs")) return { fill: "rod_shelf", drawers: 0, shelves: n[0] ?? 1 };
    if (p[0] === "s") return { fill: "shelves", drawers: 0, shelves: n[0] ?? 3 };
    if (p[0] === "d") return { fill: "drawers", drawers: n[0] ?? 3, shelves: 0 };
    if (p[0] === "r") return { fill: "rod", drawers: 0, shelves: 0 };
    if (p[0] === "k") return { fill: "sink", drawers: 0, shelves: 0 };
    if (p[0] === "v") return { fill: "oven", drawers: 1, shelves: 0 };
    return { fill: "open", drawers: 0, shelves: 0 };
  });
}

const W: Record<Locale, { units: (n: number) => string; secs: (n: number) => string; drawers: (n: number) => string; shelves: (n: number) => string; rails: (n: number) => string; upper: string; noUpper: string; corner: string; handle: Record<HandleType, string>; led: string; sliding: string; hinged: string; open: string; wall: string }> = {
  en: {
    units: (n) => `${n} base units`, secs: (n) => `${n} section${n > 1 ? "s" : ""}`, drawers: (n) => `${n} drawer${n > 1 ? "s" : ""}`, shelves: (n) => `${n} shelves`, rails: (n) => `${n} hanging rail${n > 1 ? "s" : ""}`,
    upper: "wall cabinets above", noUpper: "no wall cabinets", corner: "L-shaped, two walls",
    handle: { bar: "Bar handles", knob: "Round knobs", gola: "Handle-less gola groove", push: "Push-to-open, no handles" },
    led: "LED lighting", sliding: "Sliding doors", hinged: "Hinged doors", open: "Open, no doors", wall: "Hung on concealed brackets",
  },
  nl: {
    units: (n) => `${n} onderkasten`, secs: (n) => `${n} ${n > 1 ? "vakken" : "vak"}`, drawers: (n) => `${n} ${n > 1 ? "lades" : "lade"}`, shelves: (n) => `${n} planken`, rails: (n) => `${n} ${n > 1 ? "kledingroedes" : "kledingroede"}`,
    upper: "bovenkasten erboven", noUpper: "zonder bovenkasten", corner: "L-vorm, twee wanden",
    handle: { bar: "Staafgrepen", knob: "Ronde knoppen", gola: "Greeploos gola-profiel", push: "Push-to-open, zonder grepen" },
    led: "Ledverlichting", sliding: "Schuifdeuren", hinged: "Draaideuren", open: "Open, zonder deuren", wall: "Aan verdekte ophangbeslagen",
  },
  es: {
    units: (n) => `${n} módulos bajos`, secs: (n) => `${n} ${n > 1 ? "módulos" : "módulo"}`, drawers: (n) => `${n} ${n > 1 ? "cajones" : "cajón"}`, shelves: (n) => `${n} baldas`, rails: (n) => `${n} ${n > 1 ? "barras" : "barra"} de colgar`,
    upper: "muebles altos encima", noUpper: "sin muebles altos", corner: "En L, dos paredes",
    handle: { bar: "Tiradores de barra", knob: "Pomos redondos", gola: "Perfil gola sin tiradores", push: "Apertura push, sin tiradores" },
    led: "Iluminación LED", sliding: "Puertas correderas", hinged: "Puertas batientes", open: "Abierto, sin puertas", wall: "Colgado con herrajes ocultos",
  },
  ru: {
    units: (n) => `${n} ${n >= 5 ? "нижних модулей" : "нижних модуля"}`, secs: (n) => `${n} ${n === 1 ? "секция" : n < 5 ? "секции" : "секций"}`,
    drawers: (n) => `${n} ${n === 1 ? "ящик" : n < 5 ? "ящика" : "ящиков"}`, shelves: (n) => `${n} ${n < 5 ? "полки" : "полок"}`, rails: (n) => `${n} ${n === 1 ? "штанга" : "штанги"} для одежды`,
    upper: "верхние шкафы", noUpper: "без верхних шкафов", corner: "Г-образная, две стены",
    handle: { bar: "Ручки-скобы", knob: "Круглые ручки", gola: "Без ручек, профиль Gola", push: "Открывание нажатием, без ручек" },
    led: "LED-подсветка", sliding: "Раздвижные двери", hinged: "Распашные двери", open: "Открытый, без дверей", wall: "Навешивается на скрытые навесы",
  },
};

function points(lang: Locale, r: Row, secs: Section[], wing: Section[]): [string, string, string] {
  const w = W[lang];
  const all = [...secs, ...wing];
  const drawers = all.reduce((a, s) => a + (s.fill.startsWith("drawers") || s.fill === "oven" ? s.drawers : 0), 0);
  const shelves = all.reduce((a, s) => a + (["shelves", "drawers_shelves", "rod_shelf"].includes(s.fill) ? s.shelves : 0), 0);
  const rails = all.filter((s) => s.fill === "rod" || s.fill === "rod_shelf").length;
  const [, , , type, , , , , doors, handle, , led] = r;
  let first: string;
  if (type === "kitchen") first = `${wing.length ? w.corner : w.units(secs.length)}, ${r[16]?.upper === false ? w.noUpper : w.upper}`;
  else first = [w.secs(secs.length), rails ? w.rails(rails) : "", drawers ? w.drawers(drawers) : shelves ? w.shelves(shelves) : ""].filter(Boolean).join(" · ");
  const second = doors === "sliding" ? w.sliding : type === "wallshelf" || (doors === "none" && !drawers) ? w.open : w.handle[handle];
  const third = led ? w.led : type === "wallcab" || type === "wallshelf" ? w.wall : doors === "hinged" ? w.hinged : doors === "sliding" ? w.handle.push : w.open;
  return [first[0].toUpperCase() + first.slice(1), second, third === second ? w.hinged : third];
}

// prettier-ignore
const ROWS: Row[] = [
  // ---- kitchens
  ["singel", "Singel", "kitchen", "kitchen", 2400, 860, 560, "d3,s1,k,v,d2", "hinged", "gola", 1, 1, "W1000", "3012", "#eef0ee", {
    en: ["All-white handle-less kitchen", "A 2.4 m kitchen in snow-white supermatt with a gola groove instead of handles, white wall cabinets and LED over the worktop. Calm, bright and easy to wipe."],
    nl: ["Volledig witte greeploze keuken", "Een keuken van 2,4 m in sneeuwwit supermat met een gola-greep in plaats van grepen, witte bovenkasten en led boven het werkblad. Rustig, licht en makkelijk schoon te houden."],
    es: ["Cocina blanca sin tiradores", "Una cocina de 2,4 m en blanco nieve supermate con perfil gola en lugar de tiradores, muebles altos blancos y LED sobre la encimera. Tranquila, luminosa y fácil de limpiar."],
    ru: ["Белая кухня без ручек", "Кухня 2,4 м в снежно-белом суперматовом цвете с профилем Gola вместо ручек, белыми верхними шкафами и подсветкой над столешницей. Спокойная, светлая и легко моется."] }],
  ["rokin", "Rokin", "kitchen", "kitchen", 3200, 860, 560, "d3,s1,k,s1,v,d3", "hinged", "bar", 1, 1, "U164", "K005", "#e7e3dd", {
    en: ["3.2 m kitchen in oyster oak and anthracite", "Light Urban oak fronts on an anthracite body, two drawer stacks either side of the sink and oven, and long bar handles. A full working wall for a family."],
    nl: ["Keuken van 3,2 m in oestereiken en antraciet", "Lichte Urban-eiken fronten op een antraciet kast, twee ladekolommen naast spoelbak en oven en lange staafgrepen. Een volledige werkwand voor een gezin."],
    es: ["Cocina de 3,2 m en roble ostra y antracita", "Frentes de roble Urban claro sobre cuerpo antracita, dos cajoneras a los lados del fregadero y el horno y tiradores largos. Una pared de trabajo completa para una familia."],
    ru: ["Кухня 3,2 м: светлый дуб и антрацит", "Фасады светлого дуба Урбан на антрацитовом корпусе, два блока ящиков по бокам от мойки и духовки и длинные ручки-скобы. Полноценная рабочая стена для семьи."] }],
  ["spui", "Spui", "kitchen", "kitchen", 1800, 860, 560, "d3,k,v", "hinged", "knob", 1, 0, "W980", "U638", "#e9ece5", {
    en: ["Compact 1.8 m kitchen in sage green", "Drawers, sink and oven on 1.8 metres: a small kitchen for a studio flat, with sage-green fronts, round knobs and wall cabinets above."],
    nl: ["Compacte keuken van 1,8 m in saliegroen", "Lades, spoelbak en oven op 1,8 meter: een kleine keuken voor een studio, met saliegroene fronten, ronde knoppen en bovenkasten."],
    es: ["Cocina compacta de 1,8 m en verde salvia", "Cajones, fregadero y horno en 1,8 metros: una cocina pequeña para un estudio, con frentes verde salvia, pomos redondos y muebles altos."],
    ru: ["Компактная кухня 1,8 м в шалфейном", "Ящики, мойка и духовка на 1,8 метра: маленькая кухня для студии, с фасадами цвета шалфея, круглыми ручками и верхними шкафами."] }],
  ["damrak", "Damrak", "kitchen", "kitchen", 2600, 860, 560, "s1,d3,k,v,s1", "hinged", "gola", 1, 0, "U190", "3010", "#e9e6e1", {
    en: ["Black L-shaped kitchen without wall units", "Pearl-black supermatt fronts on a black body, handle-less, on two walls. No wall cabinets: the walls stay free for tiles, shelves or art."],
    nl: ["Zwarte L-keuken zonder bovenkasten", "Parelzwarte supermatte fronten op een zwarte kast, greeploos, langs twee wanden. Geen bovenkasten: de wanden blijven vrij voor tegels, planken of kunst."],
    es: ["Cocina negra en L sin muebles altos", "Frentes negro perla supermate sobre cuerpo negro, sin tiradores, en dos paredes. Sin muebles altos: las paredes quedan libres para azulejos, baldas o cuadros."],
    ru: ["Чёрная угловая кухня без верхних шкафов", "Суперматовые фасады чёрного перламутра на чёрном корпусе, без ручек, вдоль двух стен. Без верхних шкафов: стены свободны для плитки, полок или картин."] },
    { upper: false, wing: "R1900:d2,d3,s1" }],
  ["vecht", "Vecht", "kitchen", "kitchen", 2400, 860, 560, "s1,k,d3,v,d2", "hinged", "bar", 1, 1, "W1000", "H3170", "#ede7de", {
    en: ["Corner kitchen in Kendal oak", "An L-shaped kitchen turning to the left: natural Kendal oak on white, the sink on the long wall, deep drawers on the short one and lit wall cabinets all round."],
    nl: ["Hoekkeuken in Kendal-eiken", "Een L-keuken die naar links draait: natuurlijk Kendal-eiken op wit, de spoelbak aan de lange wand, diepe lades aan de korte en verlichte bovenkasten rondom."],
    es: ["Cocina en L en roble Kendal", "Una cocina en L que gira a la izquierda: roble Kendal natural sobre blanco, fregadero en la pared larga, cajones profundos en la corta y muebles altos iluminados."],
    ru: ["Угловая кухня в дубе Кендал", "Г-образная кухня с поворотом налево: натуральный дуб Кендал на белом, мойка на длинной стене, глубокие ящики на короткой и верхние шкафы с подсветкой."] },
    { wing: "L2200:d3,s1,d2" }],
  ["ijssel", "IJssel", "kitchen", "kitchen", 2800, 860, 560, "d3,s1,k,v,d2,s1", "hinged", "knob", 1, 0, "0110", "3092", "#efe6df", {
    en: ["Terracotta kitchen with open walls", "Warm terracotta supermatt fronts with round knobs on a white body, 2.8 m of base units and no wall cabinets. Pairs well with open shelves and natural wood."],
    nl: ["Terracotta keuken met vrije wanden", "Warme terracotta supermatte fronten met ronde knoppen op een witte kast, 2,8 m onderkasten en geen bovenkasten. Mooi met open planken en natuurlijk hout."],
    es: ["Cocina terracota con paredes libres", "Frentes terracota cálido supermate con pomos redondos sobre cuerpo blanco, 2,8 m de módulos bajos y sin muebles altos. Combina con baldas abiertas y madera natural."],
    ru: ["Терракотовая кухня со свободной стеной", "Тёплые терракотовые суперматовые фасады с круглыми ручками на белом корпусе, 2,8 м нижних модулей и без верхних шкафов. Хорошо смотрится с открытыми полками и деревом."] },
    { upper: false }],
  ["marken", "Marken", "kitchen", "kitchen", 2400, 860, 560, "d3,s1,k,v,s1", "hinged", "bar", 1, 1, "W980", "U599", "#e8eaee", {
    en: ["Indigo blue kitchen", "Deep indigo fronts with steel-look bar handles on a white body, wall cabinets with LED and a light worktop. A strong colour that still reads calm."],
    nl: ["Indigoblauwe keuken", "Diep indigoblauwe fronten met staafgrepen op een witte kast, bovenkasten met led en een licht werkblad. Een uitgesproken kleur die toch rustig blijft."],
    es: ["Cocina azul índigo", "Frentes índigo profundo con tiradores de barra sobre cuerpo blanco, muebles altos con LED y encimera clara. Un color intenso que sigue siendo sereno."],
    ru: ["Кухня цвета индиго", "Глубокие фасады цвета индиго с ручками-скобами на белом корпусе, верхние шкафы с подсветкой и светлая столешница. Яркий цвет, который остаётся спокойным."] }],
  ["texel", "Texel", "kitchen", "kitchen", 3000, 860, 560, "d3,s1,k,s1,v,d2", "hinged", "gola", 1, 1, "H1180", "3001", "#ebe8e3", {
    en: ["Light grey kitchen on an oak body", "Light grey supermatt fronts without handles, framed by Halifax oak sides. Three metres, two drawer stacks and lit wall cabinets."],
    nl: ["Lichtgrijze keuken op een eiken kast", "Lichtgrijze supermatte fronten zonder grepen, omlijst door zijkanten in Halifax-eiken. Drie meter, twee ladekolommen en verlichte bovenkasten."],
    es: ["Cocina gris claro con cuerpo de roble", "Frentes gris claro supermate sin tiradores, enmarcados por laterales de roble Halifax. Tres metros, dos cajoneras y muebles altos iluminados."],
    ru: ["Светло-серая кухня на дубовом корпусе", "Светло-серые суперматовые фасады без ручек в обрамлении боковин из дуба Галифакс. Три метра, два блока ящиков и верхние шкафы с подсветкой."] }],
  ["gouda", "Gouda", "kitchen", "kitchen", 2100, 860, 560, "d3,k,v", "hinged", "knob", 1, 0, "W1000", "U250", "#efe8dd", {
    en: ["Caramel beige kitchen for a small room", "Three wide units in caramel beige with round knobs: drawers, the sink and the oven, with wall cabinets over all three."],
    nl: ["Karamelbeige keuken voor een kleine ruimte", "Drie brede kasten in karamelbeige met ronde knoppen: lades, spoelbak en oven, met bovenkasten erboven."],
    es: ["Cocina beige caramelo para un espacio pequeño", "Tres módulos anchos en beige caramelo con pomos redondos: cajones, fregadero y horno, con muebles altos encima."],
    ru: ["Кухня цвета карамели для небольшой комнаты", "Три широких модуля бежево-карамельного цвета с круглыми ручками: ящики, мойка и духовка, с верхними шкафами над ними."] }],
  ["zaandam", "Zaandam", "kitchen", "kitchen", 3000, 860, 560, "d3,s1,k,v,d2,s1", "hinged", "bar", 1, 1, "U164", "K528", "#e9e5df", {
    en: ["Large corner kitchen in cashmere oak", "Three metres plus a 2.4 m side wall: Hudson cashmere oak on anthracite, nine drawers in all and lit wall cabinets around the corner."],
    nl: ["Grote hoekkeuken in kasjmier-eiken", "Drie meter plus een zijwand van 2,4 m: Hudson kasjmier-eiken op antraciet, negen lades in totaal en verlichte bovenkasten rond de hoek."],
    es: ["Gran cocina en L en roble cachemira", "Tres metros más una pared lateral de 2,4 m: roble Hudson cachemira sobre antracita, nueve cajones en total y muebles altos iluminados en la esquina."],
    ru: ["Большая угловая кухня в дубе кашемир", "Три метра и боковая стена 2,4 м: дуб Хадсон кашемир на антрацитовом корпусе, всего девять ящиков и верхние шкафы с подсветкой вокруг угла."] },
    { wing: "R2400:d3,d2,s1,s1" }],

  // ---- wardrobes
  ["utrecht", "Utrecht", "bedroom", "wardrobe", 2000, 2400, 600, "r,s5,ds3.3,r", "hinged", "bar", 1, 1, "W980", "U708", "#ecebe8", {
    en: ["Light grey wardrobe for two", "Two hanging sections at the ends, shelves and drawers in the middle, light grey fronts with bar handles and LED inside every section."],
    nl: ["Lichtgrijze kledingkast voor twee", "Twee hangvakken aan de zijkanten, planken en lades in het midden, lichtgrijze fronten met staafgrepen en led in elk vak."],
    es: ["Armario gris claro para dos", "Dos zonas de colgar en los extremos, baldas y cajones en el centro, frentes gris claro con tiradores de barra y LED en cada módulo."],
    ru: ["Светло-серый шкаф на двоих", "Две секции со штангами по краям, полки и ящики в середине, светло-серые фасады с ручками-скобами и подсветка в каждой секции."] }],
  ["haarlem", "Haarlem", "bedroom", "wardrobe", 2700, 2500, 640, "r,s6,ds3.3,r", "sliding", "push", 1, 0, "W1000", "3025~Kronospan", "#eee8de", {
    en: ["Sliding wardrobe in light Sonoma oak", "A 2.7 m wall of light oak sliding doors: nothing swings into the room. Inside, two hanging sections, shelves and a drawer stack."],
    nl: ["Schuifdeurkast in licht Sonoma-eiken", "Een wand van 2,7 m met schuifdeuren in licht eiken: niets draait de kamer in. Binnen twee hangvakken, planken en een ladekolom."],
    es: ["Armario corredero en roble Sonoma claro", "Una pared de 2,7 m de puertas correderas en roble claro: nada se abre hacia la habitación. Dentro, dos zonas de colgar, baldas y cajonera."],
    ru: ["Шкаф-купе в светлом дубе Сонома", "Стена 2,7 м из раздвижных дверей светлого дуба: ничего не открывается в комнату. Внутри две секции со штангами, полки и блок ящиков."] }],
  ["leiden", "Leiden", "bedroom", "wardrobe", 1500, 2300, 580, "r,s5,ds2.3", "hinged", "knob", 1, 0, "0110", "U590", "#e7e9ee", {
    en: ["Deep blue wardrobe, 1.5 m", "Three sections for one person: hanging, shelves, and two drawers under shelves. Deep blue fronts with round knobs on a white body."],
    nl: ["Diepblauwe kledingkast van 1,5 m", "Drie vakken voor één persoon: hangruimte, planken en twee lades onder planken. Diepblauwe fronten met ronde knoppen op een witte kast."],
    es: ["Armario azul profundo de 1,5 m", "Tres módulos para una persona: colgar, baldas y dos cajones bajo baldas. Frentes azul profundo con pomos redondos sobre cuerpo blanco."],
    ru: ["Глубокий синий шкаф 1,5 м", "Три секции для одного человека: штанга, полки и два ящика под полками. Глубокие синие фасады с круглыми ручками на белом корпусе."] }],
  ["alkmaar", "Alkmaar", "bedroom", "wardrobe", 2400, 2600, 620, "r,ds3.4,r", "sliding", "push", 1, 1, "U164", "3023", "#e6e5e3", {
    en: ["Dark grey sliding wardrobe to the ceiling", "2.6 m high, dark grey supermatt sliding doors on an anthracite body, with two wide hanging sections and LED inside."],
    nl: ["Donkergrijze schuifdeurkast tot het plafond", "2,6 m hoog, donkergrijze supermatte schuifdeuren op een antraciet kast, met twee brede hangvakken en led binnenin."],
    es: ["Armario corredero gris oscuro hasta el techo", "2,6 m de alto, puertas correderas gris oscuro supermate sobre cuerpo antracita, con dos zonas de colgar anchas y LED interior."],
    ru: ["Тёмно-серый шкаф-купе до потолка", "Высота 2,6 м, тёмно-серые суперматовые раздвижные двери на антрацитовом корпусе, две широкие секции со штангами и подсветка внутри."] }],
  ["volendam", "Volendam", "kids", "wardrobe", 1200, 2200, 560, "r,ds3.3", "hinged", "knob", 1, 0, "W980", "3105", "#e9efec", {
    en: ["Mint wardrobe for a child's room", "1.2 m wide: one side for hanging clothes, the other with three drawers and shelves. Soft mint fronts and round knobs small hands can grip."],
    nl: ["Mintgroene kledingkast voor de kinderkamer", "1,2 m breed: één kant om kleding op te hangen, de andere met drie lades en planken. Zachte mintgroene fronten en ronde knoppen voor kleine handen."],
    es: ["Armario menta para habitación infantil", "1,2 m de ancho: un lado para colgar ropa y el otro con tres cajones y baldas. Frentes menta suave y pomos redondos fáciles para manos pequeñas."],
    ru: ["Мятный шкаф для детской", "Ширина 1,2 м: одна сторона для одежды на плечиках, другая с тремя ящиками и полками. Нежные мятные фасады и круглые ручки, удобные для детских рук."] }],
  ["friesland", "Friesland", "bedroom", "wardrobe", 2760, 2400, 600, "r,s5,ds3.2,ds3.2,s5,r", "hinged", "bar", 1, 1, "W1000", "K003", "#eee6da", {
    en: ["Wall wardrobe in golden craft oak", "Six sections across 2.76 m, mirrored around the middle: hanging at the ends, shelves, and six drawers in the centre. Golden oak with long bar handles."],
    nl: ["Wandkast in goudkleurig Craft-eiken", "Zes vakken over 2,76 m, gespiegeld rond het midden: hangruimte aan de uiteinden, planken en zes lades in het midden. Goudkleurig eiken met lange staafgrepen."],
    es: ["Armario de pared en roble Craft dorado", "Seis módulos en 2,76 m, simétricos: colgar en los extremos, baldas y seis cajones en el centro. Roble dorado con tiradores largos."],
    ru: ["Шкаф во всю стену в золотистом дубе Крафт", "Шесть секций на 2,76 м, зеркально от центра: штанги по краям, полки и шесть ящиков в середине. Золотистый дуб с длинными ручками-скобами."] }],
  ["veluwe", "Veluwe", "bedroom", "wardrobe", 1800, 2300, 600, "r,s5,ds3.3", "hinged", "bar", 1, 0, "K001", "U669", "#e8ebe5", {
    en: ["Green wardrobe on white oak", "Estate green fronts on a white craft oak body: a wardrobe that brings a bit of forest into the bedroom. Hanging, shelves and three drawers."],
    nl: ["Groene kledingkast op wit eiken", "Estate-groene fronten op een kast van wit Craft-eiken: een kast die een beetje bos in de slaapkamer brengt. Hangruimte, planken en drie lades."],
    es: ["Armario verde sobre roble blanco", "Frentes verde Estate sobre cuerpo de roble Craft blanco: un armario que trae un poco de bosque al dormitorio. Colgar, baldas y tres cajones."],
    ru: ["Зелёный шкаф на белом дубе", "Фасады зелёного цвета Estate на корпусе из белого дуба Крафт: шкаф, который приносит в спальню немного леса. Штанга, полки и три ящика."] }],
  ["kwelder", "Kwelder", "bedroom", "wardrobe", 2200, 2400, 620, "r,s6,r", "sliding", "push", 1, 0, "W980", "3094", "#ecebe6", {
    en: ["Sliding wardrobe in Sonara supermatt", "Two wide hanging sections with a shelf column between them, behind sliding doors in soft Sonara supermatt that hides fingerprints."],
    nl: ["Schuifdeurkast in Sonara supermat", "Twee brede hangvakken met een plankenkolom ertussen, achter schuifdeuren in zacht Sonara supermat dat vingerafdrukken verbergt."],
    es: ["Armario corredero en Sonara supermate", "Dos zonas de colgar anchas con una columna de baldas en medio, tras puertas correderas en Sonara supermate que disimula las huellas."],
    ru: ["Шкаф-купе в суперматовом Sonara", "Две широкие секции со штангами и колонна полок между ними за раздвижными дверями мягкого суперматового цвета Sonara, на котором не видно отпечатков."] }],
  ["drenthe", "Drenthe", "bedroom", "wardrobe", 1600, 2400, 600, "r,ds3.4,r", "hinged", "knob", 1, 0, "U702", "3096", "#ebe5df", {
    en: ["Coffee brown wardrobe with knobs", "Havana coffee supermatt fronts on a cashmere grey body: two hanging sections and a drawer column between them."],
    nl: ["Koffiebruine kledingkast met knoppen", "Havana-koffie supermatte fronten op een kasjmiergrijze kast: twee hangvakken met een ladekolom ertussen."],
    es: ["Armario marrón café con pomos", "Frentes café Havana supermate sobre cuerpo gris cachemira: dos zonas de colgar y una columna de cajones entre ellas."],
    ru: ["Кофейный шкаф с круглыми ручками", "Суперматовые фасады цвета кофе Гавана на корпусе кашемирового серого: две секции со штангами и колонна ящиков между ними."] }],
  ["tulp", "Tulp", "kids", "wardrobe", 1000, 1900, 520, "r,ds2.2", "hinged", "knob", 1, 0, "W980", "3114", "#f1e9ea", {
    en: ["Low pink wardrobe for a child", "1.9 m high so a child reaches the rail: a hanging section and two drawers under shelves, in sakura pink with round knobs."],
    nl: ["Lage roze kledingkast voor een kind", "1,9 m hoog zodat een kind bij de roede kan: een hangvak en twee lades onder planken, in sakura-roze met ronde knoppen."],
    es: ["Armario rosa bajo para niños", "1,9 m de alto para que un niño alcance la barra: zona de colgar y dos cajones bajo baldas, en rosa sakura con pomos redondos."],
    ru: ["Невысокий розовый шкаф для ребёнка", "Высота 1,9 м, чтобы ребёнок доставал до штанги: секция для одежды и два ящика под полками, цвет сакуры и круглые ручки."] }],

  // ---- sideboards and chests
  ["linde", "Linde", "living", "sideboard", 2000, 800, 450, "s1,d4,s1", "hinged", "push", 1, 0, "W980", "K688", "#ede6dc", {
    en: ["Canella oak sideboard, 2 m", "Two cupboards and four drawers behind smooth natural oak fronts that open with a push. A long, quiet piece for a living or dining room."],
    nl: ["Dressoir in Canella-eiken, 2 m", "Twee kastjes en vier lades achter gladde natuurlijke eiken fronten die openen met een duw. Een lang, rustig meubel voor woon- of eetkamer."],
    es: ["Aparador de roble Canella, 2 m", "Dos armarios y cuatro cajones tras frentes lisos de roble natural que se abren al presionar. Una pieza larga y serena para salón o comedor."],
    ru: ["Комод-буфет в дубе Канелла, 2 м", "Два шкафчика и четыре ящика за гладкими фасадами натурального дуба, открывание нажатием. Длинная спокойная вещь для гостиной или столовой."] }],
  ["berk", "Berk", "bedroom", "sideboard", 1200, 900, 480, "d4,d4", "hinged", "bar", 1, 0, "W1000", "3013", "#efebe4", {
    en: ["Eight-drawer chest in breeze beige", "Two columns of four drawers for clothes, in soft beige supermatt with slim bar handles. 1.2 m wide, 90 cm high."],
    nl: ["Ladekast met acht lades in briesbeige", "Twee kolommen van vier lades voor kleding, in zacht beige supermat met smalle staafgrepen. 1,2 m breed, 90 cm hoog."],
    es: ["Cómoda de ocho cajones en beige brisa", "Dos columnas de cuatro cajones para ropa, en beige suave supermate con tiradores finos. 1,2 m de ancho y 90 cm de alto."],
    ru: ["Комод на восемь ящиков, бежевый", "Две колонны по четыре ящика для одежды, мягкий бежевый суперматовый цвет и тонкие ручки-скобы. Ширина 1,2 м, высота 90 см."] }],
  ["eik", "Eik", "living", "sideboard", 1600, 750, 450, "d3,s1,d3", "hinged", "knob", 1, 0, "W980", "K009", "#ebe3d9", {
    en: ["Dark walnut sideboard", "Drawers either side of a cupboard, in dark walnut with round knobs. Holds plates, cutlery and table linen."],
    nl: ["Dressoir in donker notenhout", "Lades aan weerszijden van een kastje, in donker noten met ronde knoppen. Voor borden, bestek en tafellinnen."],
    es: ["Aparador de nogal oscuro", "Cajones a ambos lados de un armario, en nogal oscuro con pomos redondos. Para platos, cubiertos y mantelería."],
    ru: ["Буфет в тёмном орехе", "Ящики по обе стороны от шкафчика, тёмный орех и круглые ручки. Для посуды, приборов и скатертей."] }],
  ["duin", "Duin", "living", "sideboard", 2200, 700, 420, "s1,s1,d3,s1", "hinged", "gola", 1, 0, "0110", "3019", "#f0ebe2", {
    en: ["Low cream sideboard without handles", "Sahara cream supermatt with a gola groove: three cupboards and a drawer column, 2.2 m long and only 70 cm high."],
    nl: ["Laag crèmekleurig dressoir zonder grepen", "Sahara-crème supermat met gola-greep: drie kastjes en een ladekolom, 2,2 m lang en maar 70 cm hoog."],
    es: ["Aparador bajo crema sin tiradores", "Crema Sahara supermate con perfil gola: tres armarios y una columna de cajones, 2,2 m de largo y solo 70 cm de alto."],
    ru: ["Низкий кремовый буфет без ручек", "Кремовый суперматовый цвет Сахара с профилем Gola: три шкафчика и колонна ящиков, длина 2,2 м и высота всего 70 см."] }],
  ["molen", "Molen", "bedroom", "sideboard", 600, 550, 400, "d2", "hinged", "knob", 1, 0, "W980", "U702", "#ecebe8", {
    en: ["Bedside chest in cashmere grey", "Two drawers, 60 cm wide, the height of a bed: for books, glasses and a charger. Make two for both sides."],
    nl: ["Nachtkastje in kasjmiergrijs", "Twee lades, 60 cm breed, op bedhoogte: voor boeken, bril en lader. Maak er twee voor beide kanten."],
    es: ["Mesilla en gris cachemira", "Dos cajones, 60 cm de ancho, a la altura de la cama: para libros, gafas y cargador. Encargue dos, una por lado."],
    ru: ["Прикроватная тумба кашемирового серого", "Два ящика, ширина 60 см, высота кровати: для книг, очков и зарядки. Закажите две — для обеих сторон."] }],
  ["wad", "Wad", "bedroom", "sideboard", 1800, 850, 480, "d4,s2,d4", "hinged", "bar", 1, 0, "U190", "K547", "#e7e1da", {
    en: ["Tobacco walnut chest on a black body", "Eight drawers and a cupboard in the middle: Franklin tobacco walnut fronts with bar handles, black sides and top."],
    nl: ["Ladekast in tabaksnoten op een zwarte kast", "Acht lades en een kastje in het midden: Franklin tabaksnoten fronten met staafgrepen, zwarte zijkanten en blad."],
    es: ["Cómoda de nogal tabaco con cuerpo negro", "Ocho cajones y un armario en el centro: frentes nogal Franklin tabaco con tiradores de barra, laterales y tapa negros."],
    ru: ["Комод в табачном орехе на чёрном корпусе", "Восемь ящиков и шкафчик в середине: фасады ореха Франклин табачный с ручками-скобами, чёрные боковины и крышка."] }],
  ["sluis", "Sluis", "living", "sideboard", 2400, 600, 450, "s1,d2,d2,s1", "hinged", "push", 1, 0, "U164", "4148", "#e5e4e1", {
    en: ["Low concrete-look sideboard", "A long, low unit with Beton Style fronts on an anthracite body: two cupboards and four drawers, opened with a push."],
    nl: ["Laag dressoir in betonlook", "Een lang, laag meubel met Beton Style fronten op een antraciet kast: twee kastjes en vier lades, te openen met een duw."],
    es: ["Aparador bajo efecto hormigón", "Un mueble largo y bajo con frentes Beton Style sobre cuerpo antracita: dos armarios y cuatro cajones con apertura push."],
    ru: ["Низкий буфет под бетон", "Длинный низкий модуль с фасадами Beton Style на антрацитовом корпусе: два шкафчика и четыре ящика с открыванием нажатием."] }],

  // ---- bookcases
  ["brug", "Brug", "study", "bookcase", 1200, 2000, 350, "s5,s5", "none", "push", 1, 0, "H1180", "H1180", "#ece5da", {
    en: ["Oak bookcase, 1.2 m", "Two columns of shelves in natural Halifax oak, 35 cm deep for books and files. Simple, solid and easy to fit beside a desk."],
    nl: ["Eiken boekenkast van 1,2 m", "Twee kolommen planken in natuurlijk Halifax-eiken, 35 cm diep voor boeken en ordners. Eenvoudig, stevig en past naast een bureau."],
    es: ["Librería de roble de 1,2 m", "Dos columnas de baldas en roble Halifax natural, 35 cm de fondo para libros y archivadores. Sencilla, sólida y fácil junto a un escritorio."],
    ru: ["Дубовый стеллаж 1,2 м", "Две колонны полок из натурального дуба Галифакс глубиной 35 см для книг и папок. Простой, прочный, легко встаёт рядом со столом."] }],
  ["kaai", "Kaai", "living", "bookcase", 2400, 2200, 380, "s5,ds2.3,ds2.3,s5", "none", "push", 1, 0, "U164", "K007", "#e6e2dc", {
    en: ["Living room wall in coffee oak and anthracite", "Open shelves at the sides, four drawers with shelves above in the middle: an anthracite frame with Urban coffee oak drawer fronts."],
    nl: ["Woonkamerwand in koffie-eiken en antraciet", "Open planken aan de zijkanten, vier lades met planken erboven in het midden: een antraciet frame met Urban koffie-eiken ladefronten."],
    es: ["Mueble de salón en roble café y antracita", "Baldas abiertas a los lados y cuatro cajones con baldas encima en el centro: estructura antracita con frentes de roble Urban café."],
    ru: ["Стенка для гостиной: кофейный дуб и антрацит", "Открытые полки по бокам, в центре четыре ящика с полками над ними: антрацитовый каркас и фасады ящиков из кофейного дуба Урбан."] }],
  ["dijk", "Dijk", "study", "bookcase", 1800, 2400, 400, "s6,s6,s6", "none", "push", 1, 1, "W1000", "W1000", "#eceae6", {
    en: ["White library wall with lighting", "Three tall columns of shelves to 2.4 m, with LED in each column. Room for a few hundred books."],
    nl: ["Witte bibliotheekwand met verlichting", "Drie hoge kolommen planken tot 2,4 m, met led in elke kolom. Ruimte voor een paar honderd boeken."],
    es: ["Pared biblioteca blanca con luz", "Tres columnas altas de baldas hasta 2,4 m, con LED en cada una. Espacio para unos cientos de libros."],
    ru: ["Белая библиотека с подсветкой", "Три высокие колонны полок до 2,4 м с подсветкой в каждой. Места на несколько сотен книг."] }],
  ["linge", "Linge", "kids", "bookcase", 1000, 1600, 320, "s3,ds2.2", "none", "knob", 1, 0, "W980", "3091", "#e7ecef", {
    en: ["Low children's shelving in satin blue", "1.6 m high, so everything is in reach: open shelves on one side, two blue drawers for toys on the other."],
    nl: ["Lage kinderkast in satijnblauw", "1,6 m hoog, zodat alles binnen bereik is: open planken aan de ene kant, twee blauwe lades voor speelgoed aan de andere."],
    es: ["Estantería infantil baja en azul satén", "1,6 m de alto para que todo esté al alcance: baldas abiertas a un lado y dos cajones azules para juguetes al otro."],
    ru: ["Невысокий детский стеллаж, атласный синий", "Высота 1,6 м, чтобы всё было под рукой: открытые полки с одной стороны и два синих ящика для игрушек с другой."] }],
  ["plantage", "Plantage", "living", "bookcase", 2700, 2000, 400, "s4,s4,ds2.2,s4,s4", "none", "push", 1, 1, "3025~Kronospan", "3025~Kronospan", "#efe8dc", {
    en: ["Light oak shelving wall, 2.7 m", "Five columns of light Sonoma oak with two drawers in the middle and LED in every column. A wall for books, plants and records."],
    nl: ["Wand van licht eiken, 2,7 m", "Vijf kolommen licht Sonoma-eiken met twee lades in het midden en led in elke kolom. Een wand voor boeken, planten en platen."],
    es: ["Pared de estanterías en roble claro, 2,7 m", "Cinco columnas de roble Sonoma claro con dos cajones en el centro y LED en cada una. Para libros, plantas y discos."],
    ru: ["Стеллаж во всю стену из светлого дуба, 2,7 м", "Пять колонн светлого дуба Сонома с двумя ящиками в центре и подсветкой в каждой колонне. Для книг, растений и пластинок."] }],
  ["esdoorn", "Esdoorn", "study", "bookcase", 800, 2200, 350, "s6,s6", "none", "push", 1, 0, "W980", "W980", "#ebebe8", {
    en: ["Narrow white bookcase, 80 cm", "Two slim columns to 2.2 m for a niche beside a window or door. Twelve shelves in 80 centimetres."],
    nl: ["Smalle witte boekenkast van 80 cm", "Twee smalle kolommen tot 2,2 m voor een nis naast een raam of deur. Twaalf planken op 80 centimeter."],
    es: ["Librería blanca estrecha de 80 cm", "Dos columnas finas hasta 2,2 m para un hueco junto a una ventana o puerta. Doce baldas en 80 centímetros."],
    ru: ["Узкий белый стеллаж 80 см", "Две узкие колонны до 2,2 м для ниши у окна или двери. Двенадцать полок на 80 сантиметрах."] }],

  // ---- TV units
  ["pier", "Pier", "living", "tvunit", 2000, 500, 420, "o,d2,d2,o", "none", "gola", 0, 1, "W980", "H3170", "#ece6dc", {
    en: ["TV unit with oak drawers", "Open ends for a receiver and speakers, four Kendal oak drawers in the middle and LED in the open niches. White body, no handles."],
    nl: ["Tv-meubel met eiken lades", "Open uiteinden voor receiver en speakers, vier Kendal-eiken lades in het midden en led in de open nissen. Witte kast, zonder grepen."],
    es: ["Mueble TV con cajones de roble", "Huecos abiertos en los extremos para receptor y altavoces, cuatro cajones de roble Kendal en el centro y LED en los huecos. Cuerpo blanco, sin tiradores."],
    ru: ["ТВ-тумба с дубовыми ящиками", "Открытые ниши по краям для ресивера и колонок, четыре ящика из дуба Кендал в центре и подсветка в нишах. Белый корпус, без ручек."] }],
  ["stroom", "Stroom", "living", "tvunit", 2400, 450, 450, "o,d1,d1,d1,o", "none", "push", 0, 1, "U164", "K528", "#e7e3dd", {
    en: ["Long floating TV unit, 2.4 m", "Low and long: three wide drawers in cashmere oak between two lit niches, on an anthracite body that sits off the floor."],
    nl: ["Lang tv-meubel van 2,4 m", "Laag en lang: drie brede lades in kasjmier-eiken tussen twee verlichte nissen, op een antraciet kast."],
    es: ["Mueble TV largo de 2,4 m", "Bajo y largo: tres cajones anchos en roble cachemira entre dos huecos iluminados, sobre cuerpo antracita."],
    ru: ["Длинная ТВ-тумба 2,4 м", "Низкая и длинная: три широких ящика из дуба кашемир между двумя нишами с подсветкой, на антрацитовом корпусе."] }],
  ["wilg", "Wilg", "living", "tvunit", 1600, 550, 400, "d2,o,d2", "none", "knob", 0, 0, "W1000", "3013", "#efebe4", {
    en: ["Beige TV unit with an open centre", "An open niche for the devices between two pairs of beige drawers with round knobs. 1.6 m for a smaller living room."],
    nl: ["Beige tv-meubel met open midden", "Een open nis voor apparaten tussen twee paar beige lades met ronde knoppen. 1,6 m voor een kleinere woonkamer."],
    es: ["Mueble TV beige con centro abierto", "Un hueco abierto para los aparatos entre dos pares de cajones beige con pomos redondos. 1,6 m para un salón más pequeño."],
    ru: ["Бежевая ТВ-тумба с открытой нишей", "Открытая ниша для техники между двумя парами бежевых ящиков с круглыми ручками. 1,6 м для небольшой гостиной."] }],
  ["eem", "Eem", "living", "tvunit", 1800, 400, 400, "o,d1,d1,o", "none", "push", 0, 1, "U190", "6002", "#e4e3e1", {
    en: ["Black gloss TV unit", "Black gloss drawer fronts on a black body, lit niches at the ends: a low, dark unit that disappears under the screen."],
    nl: ["Zwart hoogglans tv-meubel", "Zwarte hoogglans ladefronten op een zwarte kast, verlichte nissen aan de uiteinden: een laag, donker meubel dat onder het scherm verdwijnt."],
    es: ["Mueble TV negro brillo", "Frentes de cajón negro brillo sobre cuerpo negro y huecos iluminados en los extremos: un mueble bajo y oscuro que desaparece bajo la pantalla."],
    ru: ["Чёрная глянцевая ТВ-тумба", "Чёрные глянцевые фасады ящиков на чёрном корпусе и ниши с подсветкой по краям: низкая тёмная тумба, незаметная под экраном."] }],
  ["maas", "Maas", "living", "tvunit", 2200, 600, 450, "s1,d2,d2,s1", "hinged", "bar", 0, 0, "W980", "K521", "#e6ebe6", {
    en: ["Smoky green TV unit with doors", "Closed cupboards at the ends and four drawers in the middle, in smoky green with bar handles. Hides cables, games and remote controls."],
    nl: ["Rookgroen tv-meubel met deurtjes", "Dichte kastjes aan de uiteinden en vier lades in het midden, in rookgroen met staafgrepen. Verbergt kabels, spellen en afstandsbedieningen."],
    es: ["Mueble TV verde ahumado con puertas", "Armarios cerrados en los extremos y cuatro cajones en el centro, en verde ahumado con tiradores de barra. Oculta cables, juegos y mandos."],
    ru: ["ТВ-тумба дымчато-зелёная с дверцами", "Закрытые шкафчики по краям и четыре ящика в центре, дымчато-зелёный цвет и ручки-скобы. Прячет кабели, игры и пульты."] }],
  ["waal", "Waal", "living", "tvunit", 1400, 500, 400, "o,d2,o", "none", "push", 0, 0, "K001", "K001", "#efebe5", {
    en: ["Small TV unit in white oak", "1.4 m of white craft oak: two drawers in the middle and open niches at the sides for a console and books."],
    nl: ["Klein tv-meubel in wit eiken", "1,4 m wit Craft-eiken: twee lades in het midden en open nissen aan de zijkanten voor een console en boeken."],
    es: ["Mueble TV pequeño en roble blanco", "1,4 m de roble Craft blanco: dos cajones en el centro y huecos abiertos a los lados para una consola y libros."],
    ru: ["Небольшая ТВ-тумба в белом дубе", "1,4 м белого дуба Крафт: два ящика в центре и открытые ниши по бокам для приставки и книг."] }],
  ["noord", "Noord", "living", "tvunit", 2600, 450, 420, "o,d2,d2,d2,o", "none", "gola", 0, 1, "3025~Kronospan", "3022", "#ebe7e1", {
    en: ["Royal grey and oak TV unit, 2.6 m", "Six royal grey drawers without handles on a light oak body, with lit open ends. For a large screen and a wide wall."],
    nl: ["Tv-meubel in koningsgrijs en eiken, 2,6 m", "Zes koningsgrijze lades zonder grepen op een licht eiken kast, met verlichte open uiteinden. Voor een groot scherm en een brede wand."],
    es: ["Mueble TV gris real y roble, 2,6 m", "Seis cajones gris real sin tiradores sobre cuerpo de roble claro, con extremos abiertos iluminados. Para una pantalla grande y una pared ancha."],
    ru: ["ТВ-тумба: королевский серый и дуб, 2,6 м", "Шесть ящиков королевского серого без ручек на корпусе светлого дуба, с подсвеченными открытыми нишами. Для большого экрана и широкой стены."] }],

  // ---- shoe cabinets
  ["stoep", "Stoep", "hallway", "shoe", 800, 1000, 320, "s3,s3", "hinged", "bar", 1, 0, "W980", "3025~Kronospan", "#efe9df", {
    en: ["Shoe cabinet in light oak", "Two doors and eight shoe shelves in 80 cm, only 32 cm deep for a narrow hall. The top works as a shelf for keys."],
    nl: ["Schoenenkast in licht eiken", "Twee deuren en acht schoenplanken op 80 cm, maar 32 cm diep voor een smalle gang. Het blad is een plank voor sleutels."],
    es: ["Zapatero en roble claro", "Dos puertas y ocho baldas para zapatos en 80 cm, solo 32 cm de fondo para un pasillo estrecho. Encima, sitio para las llaves."],
    ru: ["Обувница в светлом дубе", "Две дверцы и восемь полок для обуви на 80 см, глубина всего 32 см для узкой прихожей. Сверху — место для ключей."] }],
  ["zand", "Zand", "hallway", "shoe", 1200, 600, 350, "s2,s2", "hinged", "knob", 1, 0, "W1000", "U590", "#e7e9ee", {
    en: ["Low blue shoe bench", "60 cm high, so it doubles as a bench to sit on while putting shoes on. Deep blue doors with round knobs."],
    nl: ["Lage blauwe schoenenbank", "60 cm hoog, zodat je erop kunt zitten bij het aantrekken van schoenen. Diepblauwe deuren met ronde knoppen."],
    es: ["Banco zapatero azul bajo", "60 cm de alto, sirve también de banco para sentarse al calzarse. Puertas azul profundo con pomos redondos."],
    ru: ["Низкая синяя обувница-скамья", "Высота 60 см — на ней удобно сидеть, обуваясь. Глубокие синие дверцы с круглыми ручками."] }],
  ["loper", "Loper", "hallway", "shoe", 600, 1200, 300, "s4", "hinged", "push", 1, 0, "0110", "3001", "#ebebe9", {
    en: ["Slim shoe tower, 60 cm", "One door, four shelves, 30 cm deep: fits beside the front door where nothing else does. Light grey, opens with a push."],
    nl: ["Smalle schoenenkast van 60 cm", "Eén deur, vier planken, 30 cm diep: past naast de voordeur waar niets anders past. Lichtgrijs, opent met een duw."],
    es: ["Zapatero alto y estrecho de 60 cm", "Una puerta, cuatro baldas y 30 cm de fondo: cabe junto a la puerta de entrada donde no cabe nada más. Gris claro, apertura push."],
    ru: ["Узкая обувница-колонна 60 см", "Одна дверца, четыре полки, глубина 30 см: встаёт у входной двери, где больше ничего не помещается. Светло-серая, открывается нажатием."] }],
  ["deur", "Deur", "hallway", "shoe", 1000, 900, 350, "s2,d2", "hinged", "bar", 1, 0, "U164", "K005", "#e7e3dd", {
    en: ["Shoe cabinet with drawers", "Shoes behind one door, gloves, scarves and keys in two drawers behind the other. Oyster oak on anthracite."],
    nl: ["Schoenenkast met lades", "Schoenen achter de ene deur, handschoenen, sjaals en sleutels in twee lades achter de andere. Oester-eiken op antraciet."],
    es: ["Zapatero con cajones", "Zapatos tras una puerta y guantes, bufandas y llaves en dos cajones tras la otra. Roble ostra sobre antracita."],
    ru: ["Обувница с ящиками", "Обувь за одной дверцей, перчатки, шарфы и ключи в двух ящиках за другой. Светлый дуб на антрацитовом корпусе."] }],
  ["mat", "Mat", "hallway", "shoe", 1400, 800, 380, "s2,d2,s2", "hinged", "knob", 1, 0, "W980", "3096", "#ebe5df", {
    en: ["Coffee brown shoe cabinet, 1.4 m", "Shelves for shoes at both ends and two drawers in the middle, in Havana coffee supermatt with round knobs."],
    nl: ["Koffiebruine schoenenkast van 1,4 m", "Planken voor schoenen aan beide kanten en twee lades in het midden, in Havana-koffie supermat met ronde knoppen."],
    es: ["Zapatero marrón café de 1,4 m", "Baldas para zapatos en ambos extremos y dos cajones en el centro, en café Havana supermate con pomos redondos."],
    ru: ["Кофейная обувница 1,4 м", "Полки для обуви по краям и два ящика в середине, суперматовый кофе Гавана и круглые ручки."] }],

  // ---- hallway units
  ["gang", "Gang", "hallway", "hallway", 1600, 2300, 550, "rs1,ds2.4", "none", "bar", 1, 1, "W980", "H3170", "#ece6dc", {
    en: ["Open hallway unit in Kendal oak", "A coat rail with a hat shelf on one side, shelves and two oak drawers on the other, lit from above. Everything in reach on the way out."],
    nl: ["Open halkast in Kendal-eiken", "Een kapstokroede met hoedenplank aan de ene kant, planken en twee eiken lades aan de andere, verlicht van boven. Alles bij de hand als je weggaat."],
    es: ["Recibidor abierto en roble Kendal", "Barra para abrigos con balda a un lado y baldas y dos cajones de roble al otro, con luz superior. Todo a mano al salir."],
    ru: ["Открытая прихожая в дубе Кендал", "Штанга для верхней одежды с полкой для шапок с одной стороны, полки и два дубовых ящика с другой, подсветка сверху. Всё под рукой на выходе."] }],
  ["portaal", "Portaal", "hallway", "hallway", 1200, 2200, 520, "rs1,s5", "none", "knob", 1, 0, "W1000", "U702", "#ecebe8", {
    en: ["Compact hallway unit, 1.2 m", "Coats on one side, bags and shoes on five shelves on the other. White with a cashmere grey accent."],
    nl: ["Compacte halkast van 1,2 m", "Jassen aan de ene kant, tassen en schoenen op vijf planken aan de andere. Wit met een kasjmiergrijs accent."],
    es: ["Recibidor compacto de 1,2 m", "Abrigos a un lado y bolsos y zapatos en cinco baldas al otro. Blanco con un toque gris cachemira."],
    ru: ["Компактная прихожая 1,2 м", "Верхняя одежда с одной стороны, сумки и обувь на пяти полках с другой. Белая с акцентом кашемирового серого."] }],
  ["hal", "Hal", "hallway", "hallway", 2000, 2400, 560, "rs1,ds2.4,rs1", "none", "bar", 1, 1, "U164", "K003", "#e8e2d9", {
    en: ["Family hallway wall, 2 m", "Two coat rails for a family, a drawer and shelf column between them, golden oak fronts on anthracite and LED above."],
    nl: ["Halwand voor het gezin, 2 m", "Twee kapstokroedes voor een gezin, een kolom met lades en planken ertussen, goudkleurig eiken op antraciet en led erboven."],
    es: ["Pared de recibidor familiar, 2 m", "Dos barras de abrigos para la familia, una columna de cajones y baldas entre ellas, roble dorado sobre antracita y LED arriba."],
    ru: ["Семейная прихожая во всю стену, 2 м", "Две штанги для одежды всей семьи, колонна ящиков и полок между ними, золотистый дуб на антраците и подсветка сверху."] }],
  ["trap", "Trap", "hallway", "hallway", 1000, 2100, 540, "rs1,ds2.2", "none", "bar", 1, 0, "W980", "3013", "#efebe4", {
    en: ["Small hallway unit, 1 m", "For a narrow entrance: a coat rail with a shelf above, two beige drawers and shelves beside it."],
    nl: ["Kleine halkast van 1 m", "Voor een smalle entree: een kapstokroede met plank erboven, twee beige lades en planken ernaast."],
    es: ["Recibidor pequeño de 1 m", "Para una entrada estrecha: barra para abrigos con balda encima, dos cajones beige y baldas al lado."],
    ru: ["Маленькая прихожая 1 м", "Для узкого входа: штанга для одежды с полкой сверху, рядом два бежевых ящика и полки."] }],
  ["entree", "Entree", "hallway", "hallway", 1800, 2300, 560, "rs1,s5,ds3.3", "hinged", "bar", 1, 0, "W980", "U708", "#ecebe8", {
    en: ["Closed hallway cupboard in light grey", "Everything behind light grey doors: a coat rail, shelves for shoes and bags, and three drawers. The hall stays tidy."],
    nl: ["Dichte halkast in lichtgrijs", "Alles achter lichtgrijze deuren: een kapstokroede, planken voor schoenen en tassen en drie lades. De hal blijft opgeruimd."],
    es: ["Armario de entrada cerrado en gris claro", "Todo tras puertas gris claro: barra para abrigos, baldas para zapatos y bolsos y tres cajones. La entrada siempre ordenada."],
    ru: ["Закрытый шкаф в прихожую, светло-серый", "Всё за светло-серыми дверцами: штанга для одежды, полки для обуви и сумок и три ящика. В прихожей всегда порядок."] }],
  ["drempel", "Drempel", "hallway", "hallway", 1400, 2200, 540, "rs1,ds2.3", "none", "knob", 1, 0, "K001", "3097", "#e9eae2", {
    en: ["Olive hallway unit on white oak", "Coat rail and hat shelf, olive supermatt drawers with round knobs and shelves above them, on a white craft oak frame."],
    nl: ["Olijfgroene halkast op wit eiken", "Kapstokroede en hoedenplank, olijfgroene supermatte lades met ronde knoppen en planken erboven, op een frame van wit Craft-eiken."],
    es: ["Recibidor oliva sobre roble blanco", "Barra para abrigos y balda, cajones oliva supermate con pomos redondos y baldas encima, sobre estructura de roble Craft blanco."],
    ru: ["Оливковая прихожая на белом дубе", "Штанга и полка для шапок, оливковые суперматовые ящики с круглыми ручками и полки над ними, каркас из белого дуба Крафт."] }],

  // ---- wall cabinets
  ["zolder", "Zolder", "study", "wallcab", 1200, 700, 320, "s1,s1", "hinged", "push", 0, 1, "W980", "H1180", "#ece5da", {
    en: ["Oak wall cabinet over a desk", "Two oak doors that open with a push and LED underneath to light the desk. Files and chargers off the work surface."],
    nl: ["Eiken hangkast boven een bureau", "Twee eiken deuren die openen met een duw en led eronder om het bureau te verlichten. Ordners en laders van het werkblad af."],
    es: ["Armario de pared de roble sobre el escritorio", "Dos puertas de roble con apertura push y LED debajo que ilumina el escritorio. Archivos y cargadores fuera de la mesa."],
    ru: ["Дубовый навесной шкаф над столом", "Две дубовые дверцы с открыванием нажатием и подсветка снизу для рабочего стола. Папки и зарядки — не на столе."] }],
  ["nis", "Nis", "living", "wallcab", 1600, 400, 350, "s1,s1,s1,s1", "hinged", "gola", 0, 1, "U164", "3023", "#e6e5e3", {
    en: ["Floating cabinet above a TV", "A long, low wall cabinet in dark grey with four doors and LED: storage over the screen without a heavy look."],
    nl: ["Zwevende kast boven de tv", "Een lange, lage hangkast in donkergrijs met vier deuren en led: opbergruimte boven het scherm zonder zwaar te ogen."],
    es: ["Mueble colgado sobre la TV", "Un armario de pared largo y bajo en gris oscuro con cuatro puertas y LED: almacenaje sobre la pantalla sin aspecto pesado."],
    ru: ["Навесной шкаф над телевизором", "Длинный низкий навесной шкаф тёмно-серого цвета с четырьмя дверцами и подсветкой: место для вещей над экраном без тяжёлого вида."] }],
  ["kamer", "Kamer", "kids", "wallcab", 900, 600, 320, "s1,s1", "hinged", "knob", 0, 0, "W980", "3093", "#ebefe7", {
    en: ["Pistachio wall cabinet for a child's room", "Two pistachio doors with round knobs, hung out of a toddler's reach for things that should stay up high."],
    nl: ["Pistachegroene hangkast voor de kinderkamer", "Twee pistachegroene deuren met ronde knoppen, buiten bereik van een peuter opgehangen voor wat hoog moet blijven."],
    es: ["Armario de pared pistacho para niños", "Dos puertas pistacho con pomos redondos, colgado fuera del alcance de los pequeños para lo que debe quedar en alto."],
    ru: ["Фисташковый навесной шкаф для детской", "Две фисташковые дверцы с круглыми ручками, висит вне досягаемости малыша — для того, что должно лежать высоко."] }],
  ["bedstee", "Bedstee", "bedroom", "wallcab", 2000, 500, 350, "s1,s1,s1,s1", "hinged", "push", 0, 0, "W1000", "3025~Kronospan", "#efe8dc", {
    en: ["Cabinet row above the bed", "Four light oak doors across 2 m above a double bed: room for spare bedding and out-of-season clothes."],
    nl: ["Kastenrij boven het bed", "Vier licht eiken deuren over 2 m boven een tweepersoonsbed: ruimte voor extra beddengoed en kleding van het andere seizoen."],
    es: ["Fila de armarios sobre la cama", "Cuatro puertas de roble claro en 2 m sobre una cama doble: sitio para ropa de cama y ropa de otra temporada."],
    ru: ["Антресоль над кроватью", "Четыре дверцы светлого дуба на 2 м над двуспальной кроватью: место для запасного белья и сезонной одежды."] }],

  // ---- wall shelves
  ["lijst", "Lijst", "living", "wallshelf", 1200, 400, 300, "o,o,o", "none", "push", 0, 0, "H1180", "H1180", "#ece5da", {
    en: ["Oak wall shelf with three niches", "A 1.2 m oak box shelf divided into three niches for books, plants and photos."],
    nl: ["Eiken wandplank met drie nissen", "Een eiken wandplank van 1,2 m in drie nissen verdeeld voor boeken, planten en foto's."],
    es: ["Estante de pared de roble con tres huecos", "Un estante caja de roble de 1,2 m dividido en tres huecos para libros, plantas y fotos."],
    ru: ["Дубовая настенная полка с тремя нишами", "Полка-короб из дуба длиной 1,2 м, разделённая на три ниши для книг, растений и фотографий."] }],
  ["richel", "Richel", "study", "wallshelf", 1600, 300, 300, "o,o,o,o", "none", "push", 0, 0, "U190", "U190", "#e6e5e2", {
    en: ["Black wall shelf, 1.6 m", "Four low black niches in a row: a graphic line on the wall above a desk or sofa."],
    nl: ["Zwarte wandplank van 1,6 m", "Vier lage zwarte nissen op een rij: een grafische lijn aan de wand boven een bureau of bank."],
    es: ["Estante de pared negro de 1,6 m", "Cuatro huecos negros bajos en fila: una línea gráfica en la pared sobre un escritorio o sofá."],
    ru: ["Чёрная настенная полка 1,6 м", "Четыре низкие чёрные ниши в ряд: графичная линия на стене над столом или диваном."] }],
  ["vakje", "Vakje", "kids", "wallshelf", 800, 600, 300, "o,o", "none", "push", 0, 0, "W980", "W980", "#ecebe8", {
    en: ["White wall shelf for a child's room", "Two tall white niches for picture books and toys, hung at a height a child can reach."],
    nl: ["Witte wandplank voor de kinderkamer", "Twee hoge witte nissen voor prentenboeken en speelgoed, opgehangen op een hoogte waar een kind bij kan."],
    es: ["Estante blanco para habitación infantil", "Dos huecos blancos altos para cuentos y juguetes, colgados a una altura que un niño alcanza."],
    ru: ["Белая настенная полка для детской", "Две высокие белые ниши для книжек с картинками и игрушек, вешается на высоте, удобной ребёнку."] }],
  ["venster", "Venster", "living", "wallshelf", 2000, 350, 300, "o,o,o,o,o", "none", "push", 0, 1, "K003", "K003", "#eee6da", {
    en: ["Lit golden oak shelf, 2 m", "Five niches in golden craft oak with LED in each: a long shelf that lights the wall in the evening."],
    nl: ["Verlichte plank in goudkleurig eiken, 2 m", "Vijf nissen in goudkleurig Craft-eiken met led in elke nis: een lange plank die 's avonds de wand verlicht."],
    es: ["Estante iluminado de roble dorado, 2 m", "Cinco huecos en roble Craft dorado con LED en cada uno: un estante largo que ilumina la pared por la noche."],
    ru: ["Полка из золотистого дуба с подсветкой, 2 м", "Пять ниш из золотистого дуба Крафт с подсветкой в каждой: длинная полка, которая вечером освещает стену."] }],
];

export const MORE_COLLECTIONS: Collection[] = ROWS.map((r) => {
  const [id, name, room, type, width, height, depth, spec, doors, handle, plinth, led, body, front, ground, t, k] = r;
  const sections = parse(spec);
  const wm = k?.wing?.match(/^([LR])(\d+):(.+)$/);
  const wing = wm ? { side: (wm[1] === "L" ? "left" : "right") as "left" | "right", length: Number(wm[2]), sections: parse(wm[3]) } : undefined;
  const text = (lang: Locale) => ({ title: t[lang][0], text: t[lang][1], points: points(lang, r, sections, wing?.sections ?? []) });
  return {
    id, name, room, type, width, height, depth, sections, doors, handle, plinth: !!plinth, lighting: !!led,
    ...(type === "kitchen" ? { upper: k?.upper ?? true, wing } : {}),
    body: [body, "W980"], front: [front, body], ground,
    t: { en: text("en"), nl: text("nl"), es: text("es"), ru: text("ru") },
  };
});
