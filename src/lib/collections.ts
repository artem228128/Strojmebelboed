// Designer collections: finished designs by the studio, built from boards that are in the catalogue.
// Each one opens in the configurator, where size, interior and decors can still be changed.
import type { Locale } from "@/i18n/dict";
import { normalizeConfig } from "./configurator/engine";
import type { MaterialSet } from "./configurator/materials";
import type { Config, DoorType, FurnitureType, HandleType, Section } from "./configurator/types";
import { MORE_COLLECTIONS } from "./collections-more";

export type Room = "kitchen" | "bedroom" | "living" | "hallway" | "study" | "kids";
export const ROOMS: Room[] = ["kitchen", "bedroom", "living", "hallway", "study", "kids"];

interface Text { title: string; text: string; points: [string, string, string] }

export interface Collection {
  id: string;
  name: string;
  room: Room;
  type: FurnitureType;
  width: number;
  height: number;
  depth: number;
  sections: Section[];
  doors: DoorType;
  handle: HandleType;
  plinth: boolean;
  lighting: boolean;
  /** Kitchen: wall cabinets above the base units. */
  upper?: boolean;
  /** Corner kitchen: the run along the side wall. */
  wing?: Config["wing"];
  /** Decor codes in order of preference; the first one in the catalogue is used. */
  body: string[];
  front: string[];
  /** Background of the preview, picked to suit the decors. */
  ground: string;
  t: Record<Locale, Text>;
}

const S = (fill: Section["fill"], shelves = 0, drawers = 0): Section => ({ fill, shelves, drawers });

const STUDIO: Collection[] = [
  {
    id: "prinsen", name: "Prinsen", room: "kitchen", type: "kitchen",
    width: 2700, height: 860, depth: 560,
    sections: [S("shelves", 1), S("drawers", 0, 3), S("sink"), S("oven", 0, 1), S("shelves", 1)],
    wing: { side: "right", length: 2000, sections: [S("drawers", 0, 2), S("drawers", 0, 3), S("shelves", 1)] },
    doors: "hinged", handle: "knob", plinth: true, lighting: true, upper: true,
    body: ["W1000", "W980"], front: ["U702", "U727"], ground: "#ebe7e1",
    t: {
      en: { title: "Corner kitchen in cashmere grey", text: "An L-shaped kitchen for a 2.7 m wall and a 2 m side wall: cashmere-grey fronts with round knobs, the sink and oven on the long side and a run of drawers on the short one, with lit wall cabinets around the corner.", points: ["L-shaped: two walls, one worktop line", "Five drawers on the side run", "LED in the wall cabinets"] },
      nl: { title: "Hoekkeuken in kasjmiergrijs", text: "Een L-keuken voor een wand van 2,7 m en een zijwand van 2 m: kasjmiergrijze fronten met ronde knoppen, spoelbak en oven aan de lange kant, lades aan de korte kant en verlichte bovenkasten rond de hoek.", points: ["L-vorm: twee wanden, één werkbladlijn", "Vijf lades aan de zijwand", "Led in de bovenkasten"] },
      es: { title: "Cocina en L en gris cachemira", text: "Una cocina en L para una pared de 2,7 m y otra lateral de 2 m: frentes gris cachemira con pomos redondos, fregadero y horno en el lado largo, cajones en el corto y muebles altos iluminados alrededor de la esquina.", points: ["En L: dos paredes, una encimera continua", "Cinco cajones en el lado corto", "LED en los muebles altos"] },
      ru: { title: "Угловая кухня в кашемировом сером", text: "Г-образная кухня для стены 2,7 м и боковой стены 2 м: фасады кашемирового серого цвета с круглыми ручками, мойка и духовка на длинной стороне, ящики на короткой и верхние шкафы с подсветкой вокруг угла.", points: ["Г-образная: две стены, одна линия столешницы", "Пять ящиков на боковой стороне", "LED в верхних шкафах"] },
    },
  },
  {
    id: "keizer", name: "Keizer", room: "kitchen", type: "kitchen",
    width: 3000, height: 860, depth: 560,
    sections: [S("drawers", 0, 3), S("shelves", 1), S("sink"), S("oven", 0, 1), S("drawers", 0, 2)],
    doors: "hinged", handle: "bar", plinth: true, lighting: true, upper: true,
    body: ["W980", "W1000"], front: ["H3303", "H1180"], ground: "#ece6dd",
    t: {
      en: { title: "3 m kitchen in Hamilton oak", text: "A straight 3-metre kitchen: oak fronts on a white body, a deep drawer stack for pans, the sink and the oven under one worktop, and lit wall cabinets either side of the cooker hood.", points: ["Five base units and wall cabinets", "Worktop from the catalogue included", "LED in the wall cabinets"] },
      nl: { title: "Keuken van 3 m in Hamilton-eiken", text: "Een rechte keuken van 3 meter: eiken fronten op een witte kast, een diepe ladekolom voor pannen, spoelbak en oven onder één werkblad en verlichte bovenkasten naast de afzuigkap.", points: ["Vijf onderkasten en bovenkasten", "Werkblad uit de catalogus inbegrepen", "Led in de bovenkasten"] },
      es: { title: "Cocina de 3 m en roble Hamilton", text: "Una cocina lineal de 3 metros: frentes de roble sobre cuerpo blanco, cajonera profunda para ollas, fregadero y horno bajo una misma encimera y muebles altos iluminados a ambos lados de la campana.", points: ["Cinco módulos bajos y muebles altos", "Encimera del catálogo incluida", "LED en los muebles altos"] },
      ru: { title: "Кухня 3 м в дубе Гамильтон", text: "Прямая кухня на 3 метра: дубовые фасады на белом корпусе, глубокие ящики для кастрюль, мойка и духовка под одной столешницей и верхние шкафы с подсветкой по обе стороны от вытяжки.", points: ["Пять нижних модулей и верхние шкафы", "Столешница из каталога включена", "LED в верхних шкафах"] },
    },
  },
  {
    id: "haven", name: "Haven", room: "kitchen", type: "kitchen",
    width: 2400, height: 860, depth: 560,
    sections: [S("drawers", 0, 3), S("sink"), S("oven", 0, 1), S("shelves", 1)],
    doors: "hinged", handle: "gola", plinth: true, lighting: false, upper: false,
    body: ["U190", "U164"], front: ["3027", "3097"], ground: "#e6e8e3",
    t: {
      en: { title: "Handle-less kitchen in forest green", text: "A compact 2.4 m kitchen without wall cabinets: supermatt forest-green fronts with a gola groove on a black body. Open wall space above for shelves, tiles or a window.", points: ["Gola profile, no handles", "Supermatt green, fingerprint-resistant", "No wall units: an open, light wall"] },
      nl: { title: "Greeploze keuken in bosgroen", text: "Een compacte keuken van 2,4 m zonder bovenkasten: supermatte bosgroene fronten met een gola-greep op een zwarte kast. Vrije wand erboven voor planken, tegels of een raam.", points: ["Gola-profiel, zonder grepen", "Supermat groen, vingerafdrukbestendig", "Geen bovenkasten: een open, lichte wand"] },
      es: { title: "Cocina sin tiradores en verde bosque", text: "Una cocina compacta de 2,4 m sin muebles altos: frentes supermate verde bosque con perfil gola sobre cuerpo negro. Pared libre encima para baldas, azulejos o una ventana.", points: ["Perfil gola, sin tiradores", "Verde supermate, antihuellas", "Sin muebles altos: pared abierta y luminosa"] },
      ru: { title: "Кухня без ручек в лесном зелёном", text: "Компактная кухня 2,4 м без верхних шкафов: суперматовые фасады цвета лесной зелени с профилем Gola на чёрном корпусе. Свободная стена сверху — для полок, плитки или окна.", points: ["Профиль Gola, без ручек", "Суперматовый зелёный без отпечатков", "Без верхних шкафов: открытая светлая стена"] },
    },
  },
  {
    id: "amstel", name: "Amstel", room: "bedroom", type: "wardrobe",
    width: 2400, height: 2400, depth: 600,
    sections: [S("rod_shelf", 2), S("drawers_shelves", 4, 3), S("rod")],
    doors: "hinged", handle: "push", plinth: true, lighting: true,
    body: ["W980", "W1000"], front: ["H1180", "H3303"], ground: "#efe9e0",
    t: {
      en: { title: "Wardrobe in natural Halifax oak", text: "Floor-to-ceiling wardrobe with handle-less push-to-open fronts in Halifax oak and a platinum-white interior. LED lighting switches on with the doors.", points: ["Two hanging zones and a drawer column", "Push-to-open, no handles", "LED strip in every section"] },
      nl: { title: "Kledingkast in natuurlijk Halifax-eiken", text: "Kast van vloer tot plafond met greeploze push-to-open fronten in Halifax-eiken en een platinawit interieur. De ledverlichting gaat aan met de deuren.", points: ["Twee hangzones en een ladekolom", "Push-to-open, zonder grepen", "Ledstrip in elk vak"] },
      es: { title: "Armario en roble Halifax natural", text: "Armario de suelo a techo con frentes sin tirador push-to-open en roble Halifax e interior blanco platino. La luz LED se enciende al abrir las puertas.", points: ["Dos zonas de colgar y una columna de cajones", "Apertura push-to-open, sin tiradores", "Tira LED en cada módulo"] },
      ru: { title: "Шкаф в натуральном дубе Галифакс", text: "Шкаф от пола до потолка с фасадами без ручек (push-to-open) в дубе Галифакс и платиново-белым корпусом. LED-подсветка включается вместе с дверями.", points: ["Две зоны для одежды и колонна ящиков", "Push-to-open, без ручек", "LED-лента в каждой секции"] },
    },
  },
  {
    id: "vondel", name: "Vondel", room: "bedroom", type: "wardrobe",
    width: 2700, height: 2500, depth: 640,
    sections: [S("rod_shelf", 2), S("drawers_shelves", 3, 4), S("shelves", 6), S("rod")],
    doors: "sliding", handle: "push", plinth: true, lighting: true,
    body: ["W1000", "W980"], front: ["3030", "3080"], ground: "#ece9e4",
    t: {
      en: { title: "Sliding wardrobe in white marble", text: "Four-section sliding wardrobe with supermatt Toros white marble fronts. Quiet runners, a full drawer column and lighting for a walk-in feel in a bedroom wall.", points: ["Sliding doors, no swing space needed", "Supermatt marble, fingerprint-resistant", "Shoe and linen shelves"] },
      nl: { title: "Schuifdeurkast in wit marmer", text: "Schuifdeurkast met vier vakken en supermatte fronten in Toros wit marmer. Stille geleiders, een volle ladekolom en verlichting: een inloopgevoel in een slaapkamerwand.", points: ["Schuifdeuren, geen draairuimte nodig", "Supermat marmer, vingerafdrukbestendig", "Planken voor schoenen en linnen"] },
      es: { title: "Armario corredero en mármol blanco", text: "Armario corredero de cuatro módulos con frentes supermate en mármol blanco Toros. Guías silenciosas, columna de cajones completa e iluminación: sensación de vestidor en una pared del dormitorio.", points: ["Puertas correderas, sin espacio de apertura", "Mármol supermate, antihuellas", "Baldas para calzado y ropa de cama"] },
      ru: { title: "Шкаф-купе в белом мраморе", text: "Четырёхсекционный шкаф-купе с суперматовыми фасадами «Торос белый мрамор». Тихие направляющие, полная колонна ящиков и подсветка — ощущение гардеробной в стене спальни.", points: ["Раздвижные двери, не нужно место для распашных", "Суперматовый мрамор без отпечатков", "Полки для обуви и белья"] },
    },
  },
  {
    id: "grachten", name: "Grachten", room: "bedroom", type: "wardrobe",
    width: 2760, height: 2600, depth: 650,
    sections: [S("rod_shelf", 2), S("drawers_shelves", 3, 4), S("rod_shelf", 1), S("shelves", 6)],
    doors: "sliding", handle: "push", plinth: true, lighting: true,
    body: ["U164", "U162"], front: ["3077", "S072"], ground: "#e6e1da",
    t: {
      en: { title: "Dark oak and anthracite sliding wardrobe", text: "A deep, calm wall in dark oak with an anthracite interior. Built for tall rooms in canal houses: up to 2.6 m high with lighting that shows every colour true.", points: ["2.76 m wide in four sections", "Anthracite interior, dark oak fronts", "Warm LED along every rod"] },
      nl: { title: "Schuifdeurkast in donker eiken en antraciet", text: "Een diepe, rustige wand in donker eiken met een antraciet interieur. Gemaakt voor hoge kamers in grachtenpanden: tot 2,6 m hoog, met verlichting die elke kleur echt laat zien.", points: ["2,76 m breed in vier vakken", "Antraciet interieur, donker eiken fronten", "Warm ledlicht langs elke roede"] },
      es: { title: "Armario corredero en roble oscuro y antracita", text: "Una pared profunda y serena en roble oscuro con interior antracita. Pensado para techos altos: hasta 2,6 m de alto, con luz que muestra cada color tal como es.", points: ["2,76 m de ancho en cuatro módulos", "Interior antracita, frentes en roble oscuro", "LED cálido en cada barra"] },
      ru: { title: "Шкаф-купе в тёмном дубе и антраците", text: "Глубокая спокойная стена в тёмном дубе с антрацитовым корпусом. Для высоких комнат: до 2,6 м в высоту, с подсветкой, при которой видны настоящие цвета одежды.", points: ["2,76 м в ширину, четыре секции", "Антрацитовый корпус, фасады тёмный дуб", "Тёплый LED над каждой штангой"] },
    },
  },
  {
    id: "jordaan", name: "Jordaan", room: "hallway", type: "wardrobe",
    width: 1400, height: 2300, depth: 520,
    sections: [S("rod_shelf", 1), S("shelves", 6)],
    doors: "hinged", handle: "bar", plinth: true, lighting: false,
    body: ["U702", "FA41"], front: ["U702", "FA41"], ground: "#f1ece4",
    t: {
      en: { title: "Hallway wardrobe in cashmere grey", text: "A narrow 1.4 m wardrobe for the hall. Coats on hangers on one side, shoes and bags on six shelves on the other, all in soft cashmere grey with slim bar handles.", points: ["1.4 m wide for narrow halls", "Coat rail and six shoe shelves", "One colour inside and out"] },
      nl: { title: "Halkast in kasjmiergrijs", text: "Een smalle kast van 1,4 m voor de hal. Jassen op hangers aan de ene kant, schoenen en tassen op zes planken aan de andere, alles in zacht kasjmiergrijs met slanke staafgrepen.", points: ["1,4 m breed voor smalle gangen", "Jassenroede en zes schoenplanken", "Eén kleur binnen en buiten"] },
      es: { title: "Armario de recibidor en gris cachemira", text: "Un armario estrecho de 1,4 m para el recibidor. Abrigos en perchas a un lado y zapatos y bolsos en seis baldas al otro, todo en gris cachemira suave con tiradores finos.", points: ["1,4 m de ancho para pasillos estrechos", "Barra para abrigos y seis baldas para calzado", "Un solo color por dentro y por fuera"] },
      ru: { title: "Шкаф в прихожую, кашемир серый", text: "Узкий шкаф 1,4 м для прихожей. С одной стороны верхняя одежда на плечиках, с другой шесть полок для обуви и сумок; всё в мягком кашемирово-сером с тонкими ручками-рейлингами.", points: ["Ширина 1,4 м для узких прихожих", "Штанга и шесть полок для обуви", "Один цвет снаружи и внутри"] },
    },
  },
  {
    id: "lincoln", name: "Lincoln", room: "living", type: "sideboard",
    width: 1800, height: 800, depth: 450,
    sections: [S("shelves", 1), S("drawers", 0, 3), S("shelves", 1)],
    doors: "hinged", handle: "push", plinth: true, lighting: false,
    body: ["LS14", "S158"], front: ["LS14", "S158"], ground: "#efe7dc",
    t: {
      en: { title: "Walnut sideboard with a drawer centre", text: "A low sideboard in open-pore walnut: doors on both sides, three drawers in the middle for cutlery and table linen. Handle-less, so the grain runs uninterrupted.", points: ["Three central drawers", "Open-pore walnut texture", "Fits living and dining rooms"] },
      nl: { title: "Notenhouten dressoir met laden in het midden", text: "Een laag dressoir in openporig notenhout: deuren aan beide kanten, drie laden in het midden voor bestek en tafellinnen. Greeploos, zodat de nerf ononderbroken doorloopt.", points: ["Drie laden in het midden", "Openporige notenstructuur", "Past in woon- en eetkamer"] },
      es: { title: "Aparador de nogal con cajones centrales", text: "Aparador bajo en nogal de poro abierto: puertas a ambos lados y tres cajones en el centro para cubiertos y mantelería. Sin tiradores, la veta corre sin interrupciones.", points: ["Tres cajones centrales", "Textura de nogal de poro abierto", "Para salón y comedor"] },
      ru: { title: "Комод из ореха с ящиками в центре", text: "Низкий комод в ореховом декоре с открытой порой: двери по бокам и три ящика в центре для приборов и скатертей. Без ручек, рисунок дерева идёт без разрывов.", points: ["Три центральных ящика", "Текстура ореха с открытой порой", "Для гостиной и столовой"] },
    },
  },
  {
    id: "kade", name: "Kade", room: "living", type: "sideboard",
    width: 2400, height: 520, depth: 450,
    sections: [S("open"), S("drawers", 0, 2), S("drawers", 0, 2), S("open")],
    doors: "none", handle: "gola", plinth: false, lighting: true,
    body: ["U190", "U129"], front: ["8865", "U190"], ground: "#e9e6e1",
    t: {
      en: { title: "Low black TV unit with lit niches", text: "A 2.4 m media wall in deep black with metallic matt drawer fronts and a gola groove instead of handles. Open niches either side for consoles and speakers, softly lit.", points: ["2.4 m long, 52 cm high", "Gola profile, no handles", "Lit open niches for devices"] },
      nl: { title: "Lage zwarte tv-kast met verlichte nissen", text: "Een mediawand van 2,4 m in diep zwart met metallic matte ladefronten en een gola-greep in plaats van grepen. Open nissen aan beide kanten voor consoles en speakers, zacht verlicht.", points: ["2,4 m lang, 52 cm hoog", "Gola-profiel, zonder grepen", "Verlichte open nissen voor apparaten"] },
      es: { title: "Mueble de TV bajo negro con huecos iluminados", text: "Un mueble multimedia de 2,4 m en negro profundo con frentes de cajón mate metalizado y perfil gola en lugar de tiradores. Huecos abiertos a ambos lados para consolas y altavoces, con luz suave.", points: ["2,4 m de largo, 52 cm de alto", "Perfil gola, sin tiradores", "Huecos abiertos iluminados"] },
      ru: { title: "Низкая чёрная ТВ-тумба с подсвеченными нишами", text: "Медиастенка 2,4 м в глубоком чёрном с матовыми металлик-фасадами ящиков и профилем Gola вместо ручек. Открытые ниши по бокам для приставок и колонок, с мягкой подсветкой.", points: ["Длина 2,4 м, высота 52 см", "Профиль Gola, без ручек", "Подсвеченные открытые ниши"] },
    },
  },
  {
    id: "polder", name: "Polder", room: "living", type: "sideboard",
    width: 1600, height: 850, depth: 450,
    sections: [S("drawers", 0, 4), S("shelves", 1), S("drawers", 0, 4)],
    doors: "hinged", handle: "knob", plinth: true, lighting: false,
    body: ["UB40", "U638"], front: ["UB40", "U638"], ground: "#ede9df",
    t: {
      en: { title: "Olive-green chest with round knobs", text: "A warm dresser in olive green, all one colour. Two columns of four drawers around a cupboard for the things you don't want on show.", points: ["Eight drawers and a cupboard", "Olive green inside and out", "Round knobs, easy to grip"] },
      nl: { title: "Olijfgroen dressoir met ronde knoppen", text: "Een warm dressoir in olijfgroen, helemaal in één kleur. Twee kolommen van vier laden rond een kastje voor wat je liever niet laat zien.", points: ["Acht laden en een kastje", "Olijfgroen binnen en buiten", "Ronde knoppen, goed vast te pakken"] },
      es: { title: "Cómoda verde oliva con pomos redondos", text: "Una cómoda cálida en verde oliva, toda de un color. Dos columnas de cuatro cajones alrededor de un armario para lo que no quieres a la vista.", points: ["Ocho cajones y un armario", "Verde oliva por dentro y por fuera", "Pomos redondos, fáciles de agarrar"] },
      ru: { title: "Комод оливкового цвета с круглыми ручками", text: "Тёплый комод в оливково-зелёном, полностью в одном цвете. Две колонны по четыре ящика вокруг шкафчика для того, что не хочется держать на виду.", points: ["Восемь ящиков и шкафчик", "Оливковый снаружи и внутри", "Круглые ручки-кнопки"] },
    },
  },
  {
    id: "terra", name: "Terra", room: "bedroom", type: "sideboard",
    width: 1200, height: 900, depth: 480,
    sections: [S("drawers", 0, 4), S("drawers", 0, 4)],
    doors: "none", handle: "bar", plinth: true, lighting: false,
    body: ["W1000", "W980"], front: ["3092", "UB55"], ground: "#f1e9e1",
    t: {
      en: { title: "Chest of drawers in terracotta", text: "Eight deep drawers with warm terracotta fronts on a white body: a bedroom chest that brings colour without taking over the room.", points: ["Eight full-extension drawers", "Terracotta fronts, white body", "Slim bar handles"] },
      nl: { title: "Ladekast in terracotta", text: "Acht diepe laden met warme terracotta fronten op een witte kast: een ladekast voor de slaapkamer die kleur geeft zonder de kamer over te nemen.", points: ["Acht volledig uittrekbare laden", "Terracotta fronten, witte kast", "Slanke staafgrepen"] },
      es: { title: "Cajonera en terracota", text: "Ocho cajones profundos con frentes terracota sobre cuerpo blanco: una cajonera de dormitorio que aporta color sin dominar el espacio.", points: ["Ocho cajones de extracción total", "Frentes terracota, cuerpo blanco", "Tiradores finos"] },
      ru: { title: "Комод с ящиками в терракоте", text: "Восемь глубоких ящиков с тёплыми терракотовыми фасадами на белом корпусе — комод для спальни, который добавляет цвет, но не спорит с комнатой.", points: ["Восемь ящиков полного выдвижения", "Терракотовые фасады, белый корпус", "Тонкие ручки-рейлинги"] },
    },
  },
  {
    id: "gladstone", name: "Gladstone", room: "living", type: "bookcase",
    width: 1600, height: 2200, depth: 350,
    sections: [S("shelves", 5), S("shelves", 5)],
    doors: "none", handle: "push", plinth: true, lighting: true,
    body: ["H3170", "H3303"], front: ["H3170", "H3303"], ground: "#efe8dd",
    t: {
      en: { title: "Open oak bookcase with lighting", text: "A wall of books and objects in natural Kendal oak, with LED light along every shelf so the bookcase becomes the evening lamp of the room.", points: ["Ten shelves in two bays", "Natural Kendal oak", "LED under every shelf"] },
      nl: { title: "Open eiken boekenkast met verlichting", text: "Een wand vol boeken en objecten in natuurlijk Kendal-eiken, met ledlicht langs elke plank zodat de kast 's avonds de lamp van de kamer wordt.", points: ["Tien planken in twee vakken", "Natuurlijk Kendal-eiken", "Led onder elke plank"] },
      es: { title: "Librería abierta en roble con luz", text: "Una pared de libros y objetos en roble Kendal natural, con luz LED en cada balda para que la librería sea la lámpara del salón por la noche.", points: ["Diez baldas en dos módulos", "Roble Kendal natural", "LED bajo cada balda"] },
      ru: { title: "Открытый стеллаж из дуба с подсветкой", text: "Стена для книг и предметов в натуральном дубе Кендал, с LED-подсветкой каждой полки — вечером стеллаж становится светильником комнаты.", points: ["Десять полок в двух секциях", "Натуральный дуб Кендал", "LED под каждой полкой"] },
    },
  },
  {
    id: "zuidas", name: "Zuidas", room: "study", type: "bookcase",
    width: 2700, height: 2400, depth: 400,
    sections: [S("shelves", 5), S("drawers_shelves", 3, 3), S("shelves", 5), S("drawers_shelves", 3, 3)],
    doors: "none", handle: "gola", plinth: true, lighting: true,
    body: ["U780", "U171"], front: ["U780", "U171"], ground: "#e8e6e2",
    t: {
      en: { title: "Home office wall in monumental grey", text: "A full study wall in a quiet concrete-like grey: open shelving for books and files alternates with drawer columns for everything that should disappear after work.", points: ["2.7 m wall, four bays", "Two drawer columns for paperwork", "Lit shelves for evening work"] },
      nl: { title: "Thuiskantoorwand in monumentaal grijs", text: "Een volle werkkamerwand in rustig, betonachtig grijs: open planken voor boeken en ordners wisselen af met ladekolommen voor alles wat na het werk uit het zicht moet.", points: ["Wand van 2,7 m, vier vakken", "Twee ladekolommen voor papieren", "Verlichte planken voor 's avonds"] },
      es: { title: "Pared de despacho en gris monumental", text: "Una pared de despacho completa en un gris sereno tipo hormigón: baldas abiertas para libros y archivadores alternan con columnas de cajones para todo lo que debe desaparecer al acabar.", points: ["Pared de 2,7 m, cuatro módulos", "Dos columnas de cajones para papeles", "Baldas iluminadas para trabajar de noche"] },
      ru: { title: "Стена для кабинета в монументальном сером", text: "Целая стена кабинета в спокойном сером под бетон: открытые полки для книг и папок чередуются с колоннами ящиков для всего, что должно исчезнуть после работы.", points: ["Стена 2,7 м, четыре секции", "Две колонны ящиков для документов", "Подсветка полок для работы вечером"] },
    },
  },
  {
    id: "delft", name: "Delft", room: "kids", type: "bookcase",
    width: 1200, height: 2000, depth: 320,
    sections: [S("shelves", 4), S("drawers_shelves", 2, 3)],
    doors: "none", handle: "knob", plinth: true, lighting: false,
    body: ["3271", "K518"], front: ["3271", "K518"], ground: "#e7ebee",
    t: {
      en: { title: "Cool blue shelving for a child's room", text: "Open shelves for books and toys, three low drawers a child can reach, all in cool Delft blue. Shallow and stable, made to be fixed to the wall.", points: ["Drawers at child height", "Cool blue, one colour", "Wall-fixed, 32 cm deep"] },
      nl: { title: "Koelblauwe kast voor de kinderkamer", text: "Open planken voor boeken en speelgoed, drie lage laden waar een kind bij kan, alles in koel Delfts blauw. Ondiep en stevig, gemaakt om aan de muur te bevestigen.", points: ["Laden op kinderhoogte", "Koelblauw, één kleur", "Aan de muur, 32 cm diep"] },
      es: { title: "Estantería azul fresco para el cuarto infantil", text: "Baldas abiertas para libros y juguetes y tres cajones bajos al alcance de un niño, todo en azul Delft fresco. Poco profunda y estable, para fijar a la pared.", points: ["Cajones a la altura del niño", "Azul fresco, un solo color", "Fijada a la pared, 32 cm de fondo"] },
      ru: { title: "Стеллаж холодного голубого цвета в детскую", text: "Открытые полки для книг и игрушек и три нижних ящика, до которых дотянется ребёнок, — всё в прохладном дельфтском голубом. Неглубокий и устойчивый, крепится к стене.", points: ["Ящики на высоте ребёнка", "Холодный голубой, один цвет", "Крепление к стене, глубина 32 см"] },
    },
  },
  {
    id: "noordzee", name: "Noordzee", room: "kids", type: "wardrobe",
    width: 1800, height: 2000, depth: 550,
    sections: [S("rod_shelf", 1), S("drawers_shelves", 3, 3), S("shelves", 4)],
    doors: "hinged", handle: "knob", plinth: true, lighting: false,
    body: ["W980", "W1000"], front: ["3091", "3029"], ground: "#eaedef",
    t: {
      en: { title: "Children's wardrobe in blue satin", text: "A lower wardrobe a child grows into: a rail at reachable height, a drawer column and open shelves behind supermatt blue satin doors on a white body.", points: ["2 m high, rail at child height", "Supermatt blue fronts", "Knobs instead of sharp handles"] },
      nl: { title: "Kinderkledingkast in blauw satijn", text: "Een lagere kledingkast waar een kind in groeit: een roede op bereikbare hoogte, een ladekolom en open planken achter supermatte blauwe satijnen deuren op een witte kast.", points: ["2 m hoog, roede op kinderhoogte", "Supermatte blauwe fronten", "Knoppen in plaats van scherpe grepen"] },
      es: { title: "Armario infantil en azul satinado", text: "Un armario más bajo con el que crece el niño: barra a una altura alcanzable, columna de cajones y baldas tras puertas supermate en azul satinado sobre cuerpo blanco.", points: ["2 m de alto, barra a altura infantil", "Frentes supermate en azul", "Pomos en lugar de tiradores con aristas"] },
      ru: { title: "Детский шкаф в голубом атласе", text: "Невысокий шкаф, в который ребёнок «дорастает»: штанга на доступной высоте, колонна ящиков и полки за суперматовыми голубыми фасадами на белом корпусе.", points: ["Высота 2 м, штанга на уровне ребёнка", "Суперматовые голубые фасады", "Ручки-кнопки вместо острых ручек"] },
    },
  },
];

export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id);

/** The board for the first decor code the catalogue has, preferring one in stock with its edge band. */
export const COLLECTIONS: Collection[] = [...STUDIO, ...MORE_COLLECTIONS];

function boardSku(m: MaterialSet, codes: string[], usage: "body" | "front"): string | undefined {
  for (const entry of codes) {
    // "3025~Kronospan": a code two makers use for different decors, with the maker of the wanted one.
    const [code, maker] = entry.split("~");
    const hits = m.boards.filter((b) => b.code === code && b.usage.includes(usage) && (!maker || b.brand.toLowerCase() === maker.toLowerCase()));
    const best = hits.sort((a, b) => Number(b.inStock && !!b.edge) - Number(a.inStock && !!a.edge))[0];
    if (best) return best.sku;
  }
  return undefined;
}

export function collectionConfig(c: Collection, m: MaterialSet): Config {
  return normalizeConfig(
    {
      type: c.type, width: c.width, height: c.height, depth: c.depth, sections: c.sections,
      doors: c.doors, handle: c.handle, plinth: c.plinth, lighting: c.lighting, upper: c.upper, wing: c.wing,
      bodyDecor: boardSku(m, c.body, "body"), frontDecor: boardSku(m, c.front, "front") ?? boardSku(m, c.front, "body"),
    },
    m,
  );
}
