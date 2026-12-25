// Texts of the furniture, IKEA, services and business pages, and of their request form.
import type { Locale } from "@/i18n/dict";
import type { Topic } from "./topics";

type L = Record<Locale, string>;
const l = (nl: string, en: string, es: string, ru: string): L => ({ nl, en, es, ru });

export interface Choice { id: string; label: L; text?: L }

// ---------- names ----------
export const NAV: Record<Topic | "design", L> = {
  furniture: l("Meubels op maat", "Custom furniture", "Muebles a medida", "Мебель на заказ"),
  design: l("Zelf ontwerpen", "Design online", "Diseñar online", "Конструктор"),
  ikea: l("IKEA maatwerk", "Custom IKEA fronts", "Frentes para IKEA", "Фасады для IKEA"),
  services: l("Diensten", "Services", "Servicios", "Услуги"),
  business: l("Zakelijk", "For professionals", "Profesionales", "Бизнесу"),
};
/** Instead of a price that can't be given in full. */
export const onRequest = l("Prijs op aanvraag", "Price on request", "Precio a consultar", "Цена по запросу");
export const topicLabel = (t: Topic, lang: Locale) => NAV[t][lang];

// ---------- furniture ----------
export interface Category extends Choice {
  text: L;
  /** Designs of ours that show this kind of furniture. */
  match?: { rooms?: string[]; types?: string[] };
  /** Start design in the configurator, where one fits. */
  preset?: string;
}

export const CATEGORIES: Category[] = [
  { id: "kitchens", label: l("Keukens", "Kitchens", "Cocinas", "Кухни"), match: { types: ["kitchen"] }, preset: "kitchen",
    text: l("Rechte, hoek- en U-keukens met werkblad, lades en bovenkasten op de maat van uw wand.", "Straight, corner and U-shaped kitchens with worktop, drawers and wall units sized to your wall.", "Cocinas rectas, en L y en U con encimera, cajones y muebles altos a la medida de su pared.", "Прямые, угловые и П-образные кухни со столешницей, ящиками и верхними шкафами под размер стены.") },
  { id: "wardrobes", label: l("Kasten", "Wardrobes", "Armarios", "Шкафы"), match: { types: ["wardrobe"] }, preset: "wardrobe",
    text: l("Kledingkasten met draai- of schuifdeuren, van wand tot wand en tot aan het plafond.", "Wardrobes with hinged or sliding doors, from wall to wall and up to the ceiling.", "Armarios con puertas batientes o correderas, de pared a pared y hasta el techo.", "Шкафы с распашными или раздвижными дверями, от стены до стены и до потолка.") },
  { id: "walk-in-closets", label: l("Inloopkasten", "Walk-in closets", "Vestidores", "Гардеробные"),
    text: l("Open indelingen met roedes, planken en lades voor een aparte kleedruimte.", "Open interiors with rails, shelves and drawers for a separate dressing room.", "Interiores abiertos con barras, baldas y cajones para un vestidor independiente.", "Открытые системы со штангами, полками и ящиками для отдельной комнаты.") },
  { id: "hallways", label: l("Halmeubels", "Hallways", "Recibidores", "Прихожие"), match: { rooms: ["hallway"] }, preset: "hallway",
    text: l("Kapstok, schoenen en jassen achter één front, ook in een smalle gang.", "Coats, shoes and bags behind one front, even in a narrow hall.", "Abrigos y zapatos tras un mismo frente, incluso en un pasillo estrecho.", "Верхняя одежда и обувь за одним фасадом, даже в узком коридоре.") },
  { id: "bathrooms", label: l("Badkamers", "Bathrooms", "Baños", "Ванные"),
    text: l("Wastafelmeubels en hoge kasten van materiaal dat tegen vocht kan.", "Vanity units and tall cabinets in materials that cope with moisture.", "Muebles de lavabo y columnas en materiales que resisten la humedad.", "Тумбы под раковину и пеналы из материалов, которые переносят влагу.") },
  { id: "living-rooms", label: l("Woonkamers", "Living rooms", "Salones", "Гостиные"), match: { rooms: ["living"] }, preset: "tvunit",
    text: l("Tv-meubels, boekenkasten en complete wanden met open en gesloten vakken.", "TV units, bookcases and full walls with open and closed sections.", "Muebles de TV, librerías y paredes completas con módulos abiertos y cerrados.", "ТВ-тумбы, стеллажи и целые стенки с открытыми и закрытыми секциями.") },
  { id: "bedrooms", label: l("Slaapkamers", "Bedrooms", "Dormitorios", "Спальни"), match: { rooms: ["bedroom", "kids"] }, preset: "wardrobe",
    text: l("Kasten rond het bed, commodes en opbergruimte voor kinderkamers.", "Storage around the bed, chests of drawers and children's room furniture.", "Armarios alrededor de la cama, cómodas y muebles para habitaciones infantiles.", "Шкафы вокруг кровати, комоды и мебель для детских.") },
  { id: "laundry-rooms", label: l("Wasruimtes", "Laundry rooms", "Lavaderos", "Постирочные"),
    text: l("Ombouw voor wasmachine en droger, met plek voor wasmiddel en manden.", "Housing for the washer and dryer, with room for detergent and baskets.", "Muebles para lavadora y secadora, con sitio para detergentes y cestos.", "Шкафы под стиральную и сушильную машины, с местом для средств и корзин.") },
  { id: "home-offices", label: l("Werkkamers", "Home offices", "Despachos", "Кабинеты"), match: { rooms: ["study"] }, preset: "bookcase",
    text: l("Boekenwanden en bergkasten rond uw werkplek.", "Shelving walls and cabinets around your desk.", "Librerías y armarios alrededor de su escritorio.", "Книжные стенки и шкафы вокруг рабочего места.") },
  { id: "wall-panels", label: l("Wandpanelen", "Wall panels", "Paneles de pared", "Стеновые панели"),
    text: l("Panelen in hetzelfde decor als uw meubel, met uitsparingen voor stopcontacten.", "Panels in the same decor as your furniture, cut out for sockets.", "Paneles en el mismo decorado que su mueble, con huecos para enchufes.", "Панели в том же декоре, что и мебель, с вырезами под розетки.") },
  { id: "sloped-ceilings", label: l("Schuine wanden", "Sloped ceilings", "Techos inclinados", "Под скосы"),
    text: l("Kasten die de lijn van het dak volgen, zodat er geen hoek verloren gaat.", "Cabinets that follow the line of the roof, so no corner is lost.", "Armarios que siguen la línea del tejado, sin perder ningún rincón.", "Шкафы, которые повторяют линию крыши, чтобы ни один угол не пропал.") },
  { id: "under-stairs", label: l("Onder de trap", "Under the stairs", "Bajo la escalera", "Под лестницей"),
    text: l("Uittrekbare lades en kasten in de ruimte onder de trap.", "Pull-out units and cupboards in the space below the stairs.", "Módulos extraíbles y armarios en el hueco bajo la escalera.", "Выдвижные секции и шкафы в пространстве под лестницей.") },
];
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);

// ---------- IKEA ----------
export const IKEA_SYSTEMS: Choice[] = [
  { id: "metod", label: l("METOD · keuken", "METOD · kitchen", "METOD · cocina", "METOD · кухня"),
    text: l("Fronten voor deuren en lades, zijpanelen, plinten en passtukken. Stuur de lijst uit de keukenplanner of noteer de kastmaten.", "Fronts for doors and drawers, cover panels, plinths and fillers. Send the list from the kitchen planner or note the cabinet sizes.", "Frentes de puertas y cajones, paneles, zócalos y remates. Envíe la lista del planificador o anote las medidas.", "Фасады для дверей и ящиков, боковины, цоколи и доборы. Пришлите список из планировщика или запишите размеры шкафов.") },
  { id: "pax", label: l("PAX · kledingkast", "PAX · wardrobe", "PAX · armario", "PAX · шкаф"),
    text: l("Deuren, zijpanelen en een passend bovendeel tot aan het plafond. Een verlengde deur bekijken we altijd apart.", "Doors, side panels and a matching top unit up to the ceiling. We always check an extended door separately.", "Puertas, paneles laterales y un altillo a juego hasta el techo. Una puerta alargada se revisa siempre aparte.", "Двери, боковины и антресоль до потолка в том же декоре. Удлинённую дверь всегда проверяем отдельно.") },
  { id: "besta", label: l("BESTÅ · woonkamer", "BESTÅ · living room", "BESTÅ · salón", "BESTÅ · гостиная"),
    text: l("Fronten, bovenbladen en zijpanelen voor een kast of een complete tv-wand.", "Fronts, tops and side panels for one cabinet or a whole TV wall.", "Frentes, tapas y laterales para un mueble o toda una pared de TV.", "Фасады, крышки и боковины для одного шкафа или целой ТВ-стенки.") },
  { id: "other", label: l("Iets anders of inbouw", "Something else or built-in", "Otro o empotrado", "Другое или встраивание") },
];

// ---------- services ----------
export const SERVICES: Choice[] = [
  { id: "design", label: l("Ontwerp", "Design", "Diseño", "Проект"), text: l("Een ontwerper werkt uw idee uit tot tekeningen en een visualisatie. Het aantal correctierondes spreken we vooraf af.", "A designer turns your idea into drawings and a visualisation. We agree the number of revisions beforehand.", "Un diseñador convierte su idea en planos y una visualización. Acordamos antes el número de correcciones.", "Дизайнер превращает идею в чертежи и визуализацию. Число правок согласуем заранее.") },
  { id: "measure", label: l("Inmeten", "Measuring", "Medición", "Замер"), text: l("We meten de ruimte ter plaatse: uiterste maten, scheve wanden, plinten, leidingen en aansluitingen.", "We measure on site: outer sizes, uneven walls, skirting, pipes and connections.", "Medimos en su casa: medidas exteriores, paredes irregulares, rodapiés, tuberías y conexiones.", "Замеряем на месте: крайние размеры, неровности стен, плинтусы, трубы и выводы.") },
  { id: "assembly", label: l("Montage van meubels", "Furniture assembly", "Montaje de muebles", "Сборка мебели"), text: l("In elkaar zetten en afstellen van losse meubels, ook als u ze elders kocht.", "Putting together and adjusting separate pieces, also when you bought them elsewhere.", "Montaje y ajuste de muebles sueltos, también si los compró en otro sitio.", "Сборка и регулировка отдельной мебели, в том числе купленной в другом месте.") },
  { id: "kitchen", label: l("Keuken plaatsen", "Kitchen installation", "Instalación de cocinas", "Монтаж кухни"), text: l("Kasten, werkblad en fronten plaatsen en afstellen.", "Fitting and adjusting cabinets, worktop and fronts.", "Colocación y ajuste de muebles, encimera y frentes.", "Установка и регулировка шкафов, столешницы и фасадов.") },
  { id: "wardrobe", label: l("Kast plaatsen", "Wardrobe installation", "Instalación de armarios", "Монтаж шкафов"), text: l("Inbouwkasten en schuifdeuren, passend gemaakt tegen wand en plafond.", "Built-in wardrobes and sliding doors, fitted against wall and ceiling.", "Armarios empotrados y puertas correderas, ajustados a pared y techo.", "Встроенные шкафы и раздвижные двери с подгонкой к стене и потолку.") },
  { id: "thirdparty", label: l("IKEA en andere merken", "IKEA and other brands", "IKEA y otras marcas", "IKEA и другие марки"), text: l("U hebt de meubels al. Wij zetten ze in elkaar en plaatsen ze.", "You already have the furniture. We assemble and install it.", "Usted ya tiene los muebles. Nosotros los montamos e instalamos.", "Мебель у вас уже есть. Мы соберём и установим её.") },
];

// ---------- business ----------
export const OPERATIONS: Choice[] = [
  { id: "drawings", label: l("Werktekeningen", "Working drawings", "Planos técnicos", "Рабочие чертежи"), text: l("Van uw plan naar tekeningen en onderdelenlijsten.", "From your plan to drawings and parts lists.", "De su plano a dibujos y listas de piezas.", "Из вашего плана в чертежи и списки деталей.") },
  { id: "production", label: l("Productie", "Production", "Fabricación", "Изготовление"), text: l("Zagen, kanten, boren en frezen op uw maten.", "Cutting, edging, drilling and milling to your sizes.", "Corte, canteado, taladrado y fresado a sus medidas.", "Раскрой, кромка, присадка и фрезеровка по вашим размерам.") },
  { id: "hardware", label: l("Beslag en materiaal", "Hardware and boards", "Herrajes y tableros", "Комплектация"), text: l("Platen, fronten en beslag uit de catalogus, per project verzameld.", "Boards, fronts and hardware from the catalogue, gathered per project.", "Tableros, frentes y herrajes del catálogo, reunidos por proyecto.", "Плиты, фасады и фурнитура из каталога, собранные под проект.") },
  { id: "delivery", label: l("Levering", "Delivery", "Entrega", "Поставка"), text: l("Naar uw werkplaats of rechtstreeks naar de bouw.", "To your workshop or straight to the site.", "A su taller o directamente a la obra.", "В вашу мастерскую или сразу на объект.") },
  { id: "installation", label: l("Montage", "Installation", "Montaje", "Монтаж"), text: l("Onze monteurs op locatie, of alleen levering als u zelf plaatst.", "Our fitters on site, or delivery only if you install yourself.", "Nuestros montadores en la obra, o solo entrega si instala usted.", "Наши монтажники на объекте или только поставка, если ставите сами.") },
];

// ---------- the pages themselves ----------
interface PageText { title: L; lead: L; listTitle: L; formTitle: L; choose: L; messagePh: L }
export const PAGES: Record<Topic, PageText> = {
  furniture: {
    title: l("Meubels op maat", "Custom furniture", "Muebles a medida", "Мебель на заказ"),
    lead: l("Kies een ruimte. U kunt het meubel zelf in 3D ontwerpen of het aan ons overlaten.", "Choose a room. Design the piece yourself in 3D or leave it to us.", "Elija un espacio. Diseñe el mueble en 3D o déjelo en nuestras manos.", "Выберите помещение. Мебель можно собрать самому в 3D или поручить нам."),
    listTitle: l("Voor elke ruimte", "For every room", "Para cada espacio", "Для каждой комнаты"),
    formTitle: l("Laat het ons maken", "Leave it to us", "Déjelo en nuestras manos", "Поручить нам"),
    choose: l("Wat hebt u nodig?", "What do you need?", "¿Qué necesita?", "Что нужно?"),
    messagePh: l("Beschrijf wat u zoekt. Maten zijn handig, maar niet nodig.", "Describe what you are looking for. Sizes help but are not required.", "Describa lo que busca. Las medidas ayudan, pero no son necesarias.", "Опишите, что нужно. Размеры помогут, но не обязательны."),
  },
  ikea: {
    title: l("Maatwerk voor IKEA-kasten", "Custom fronts for IKEA cabinets", "Frentes a medida para muebles IKEA", "Фасады и доборы для шкафов IKEA"),
    lead: l("Houd de kasten, kies andere fronten. Stuur uw plan of een foto, wij maken er een lijst van met wat u bij IKEA koopt en wat wij leveren.", "Keep the cabinets, choose other fronts. Send your plan or a photo and we turn it into a list of what you buy at IKEA and what we supply.", "Conserve los muebles y elija otros frentes. Envíe su plano o una foto y haremos una lista de lo que compra en IKEA y lo que suministramos.", "Шкафы остаются, фасады другие. Пришлите план или фото, и мы составим список: что покупаете в IKEA, а что поставляем мы."),
    listTitle: l("Voor welke serie", "Which series", "Para qué serie", "Для каких серий"),
    formTitle: l("Stuur uw plan", "Send your plan", "Envíe su plano", "Отправьте план"),
    choose: l("Welke serie hebt u?", "Which series do you have?", "¿Qué serie tiene?", "Какая у вас серия?"),
    messagePh: l("Bijvoorbeeld: 4 onderkasten van 60 cm, 2 met lades, fronten in eiken. Een link naar de planner mag ook.", "For example: 4 base cabinets of 60 cm, 2 with drawers, oak fronts. A planner link is fine too.", "Por ejemplo: 4 muebles bajos de 60 cm, 2 con cajones, frentes de roble. También vale un enlace al planificador.", "Например: 4 нижних шкафа по 60 см, 2 с ящиками, фасады под дуб. Можно вставить ссылку на планировщик."),
  },
  services: {
    title: l("Diensten", "Services", "Servicios", "Услуги"),
    lead: l("Ontwerp, inmeten en montage, met onze meubels of zonder. U hoeft niets bij ons te kopen.", "Design, measuring and installation, with our furniture or without. You don't have to buy anything from us.", "Diseño, medición y montaje, con nuestros muebles o sin ellos. No tiene que comprarnos nada.", "Проект, замер и монтаж, с нашей мебелью или без неё. Покупать у нас ничего не обязательно."),
    listTitle: l("Wat we doen", "What we do", "Qué hacemos", "Что мы делаем"),
    formTitle: l("Beschrijf de klus", "Describe the job", "Describa el trabajo", "Опишите задачу"),
    choose: l("Welke dienst?", "Which service?", "¿Qué servicio?", "Какая услуга?"),
    messagePh: l("Wat moet er gebeuren? Vermeld verdieping, lift en gewenste datum als u die weet.", "What needs doing? Mention the floor, a lift and the date you have in mind if you know them.", "¿Qué hay que hacer? Indique planta, ascensor y fecha deseada si las sabe.", "Что нужно сделать? Если знаете, укажите этаж, лифт и желаемую дату."),
  },
  business: {
    title: l("Voor professionals", "For professionals", "Para profesionales", "Для профессионалов"),
    lead: l("Voor architecten, interieurbouwers, aannemers en monteurs. Stuur uw project en kruis aan wat wij overnemen.", "For architects, joiners, contractors and fitters. Send your project and tick what we take over.", "Para arquitectos, ebanistas, constructores y montadores. Envíe su proyecto y marque lo que asumimos.", "Для архитекторов, мебельщиков, строителей и монтажников. Пришлите проект и отметьте, что взять на нас."),
    listTitle: l("Wat wij kunnen overnemen", "What we can take over", "Qué podemos asumir", "Что мы можем взять на себя"),
    formTitle: l("Stuur uw project", "Send your project", "Envíe su proyecto", "Отправьте проект"),
    choose: l("Wat nemen wij over?", "What do we take over?", "¿Qué asumimos?", "Что берём на себя?"),
    messagePh: l("Kort over het project: aantal, planning, wat er al vaststaat.", "The project in short: quantities, planning, what is already fixed.", "El proyecto en breve: cantidades, plazos, qué está ya decidido.", "Коротко о проекте: количество, сроки, что уже решено."),
  },
};

export const CHOICES: Record<Topic, Choice[]> = { furniture: CATEGORIES, ikea: IKEA_SYSTEMS, services: SERVICES, business: OPERATIONS };
export const choiceLabel = (topic: Topic, id: string, lang: Locale) => CHOICES[topic].find((c) => c.id === id)?.label[lang] ?? id;

const UI = {
  message: l("Uw wens", "Your request", "Su solicitud", "Что хотите"),
  postcode: l("Postcode", "Postcode", "Código postal", "Почтовый индекс"),
  postcodeHint: l("Zo weten we of we bij u kunnen komen.", "So we know whether we can come to you.", "Para saber si podemos desplazarnos.", "Чтобы понять, сможем ли приехать."),
  budget: l("Budget, € (mag leeg)", "Budget, € (optional)", "Presupuesto, € (opcional)", "Бюджет, € (по желанию)"),
  company: l("Bedrijf", "Company", "Empresa", "Компания"),
  phone: l("Telefoon (mag leeg)", "Phone (optional)", "Teléfono (opcional)", "Телефон (по желанию)"),
  files: l("Plan, tekening of foto's", "Plan, drawing or photos", "Plano, dibujo o fotos", "План, чертёж или фото"),
  send: l("Aanvraag versturen", "Send request", "Enviar solicitud", "Отправить заявку"),
  chooseErr: l("Kies minstens één optie.", "Choose at least one option.", "Elija al menos una opción.", "Выберите хотя бы один вариант."),
  sentTitle: l("Aanvraag ontvangen", "Request received", "Solicitud recibida", "Заявка получена"),
  sentText: l("We nemen binnen één werkdag contact met u op.", "We will contact you within one working day.", "Le contactaremos en un día laborable.", "Свяжемся с вами в течение одного рабочего дня."),
  ref: l("Aanvraagnummer", "Request number", "Número de solicitud", "Номер заявки"),
  another: l("Nog een aanvraag", "Another request", "Otra solicitud", "Ещё одна заявка"),
  designSelf: l("Zelf ontwerpen in 3D", "Design it in 3D", "Diseñar en 3D", "Собрать самому в 3D"),
  leaveToUs: l("Laat het ons maken", "Leave it to us", "Encargárnoslo", "Поручить нам"),
  examples: l("Ontwerpen als voorbeeld", "Designs to start from", "Diseños de ejemplo", "Примеры проектов"),
  examplesNote: l("3D-ontwerpen van onze studio. De prijs is een indicatie incl. btw, levering en montage in Nederland.", "3D designs by our studio. The price is an estimate incl. VAT, delivery and installation in the Netherlands.", "Diseños 3D de nuestro estudio. El precio es orientativo e incluye IVA, entrega y montaje en los Países Bajos.", "3D-проекты нашей студии. Цена ориентировочная, с НДС, доставкой и монтажом в Нидерландах."),
  from: l("vanaf", "from", "desde", "от"),
  allFurniture: l("Alle ruimtes", "All rooms", "Todos los espacios", "Все помещения"),
  ikeaNote: l("Wij zijn een onafhankelijk bedrijf en niet verbonden aan IKEA. METOD, PAX en BESTÅ zijn merken van Inter IKEA Systems B.V.", "We are an independent company, not affiliated with IKEA. METOD, PAX and BESTÅ are trademarks of Inter IKEA Systems B.V.", "Somos una empresa independiente, sin relación con IKEA. METOD, PAX y BESTÅ son marcas de Inter IKEA Systems B.V.", "Мы независимая компания и не связаны с IKEA. METOD, PAX и BESTÅ являются товарными знаками Inter IKEA Systems B.V."),
};
export type FormUi = Record<keyof typeof UI, string>;
export const pageUi = (lang: Locale) => Object.fromEntries(Object.entries(UI).map(([k, v]) => [k, v[lang]])) as FormUi;
