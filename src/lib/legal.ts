// Legal pages: privacy (with cookies), terms of sale and the right of withdrawal, in every site language.
// Written for a Dutch company selling to consumers in the EU. Have them read by a lawyer before going
// live, and keep them in step with what the site really does (new cookies, analytics, payment provider…).
import type { Locale } from "@/i18n/dict";

export const DOCS = ["privacy", "terms", "withdrawal"] as const;
export type Doc = (typeof DOCS)[number];
export const isDoc = (v: string): v is Doc => (DOCS as readonly string[]).includes(v);

export interface LegalText {
  title: string;
  intro: string;
  sections: { h: string; p: string[] }[];
  /** Only on the withdrawal page: the model form the law prescribes. */
  form?: { h: string; lines: string[] };
}

export const UPDATED = "2026-12-18";

export const LEGAL: Record<Doc, Record<Locale, LegalText>> = {
  privacy: {
    en: {
      title: "Privacy and cookies",
      intro: "This statement explains which personal data Strojmebelboed processes when you use this website, why, and what rights you have under the General Data Protection Regulation (GDPR).",
      sections: [
        { h: "Who is responsible", p: ["The controller is the company named at the bottom of this page. For any question about your data, write to the email address given there."] },
        { h: "What we collect", p: [
          "Account: your name, email address, optionally your phone number, and your password (stored only as a secure hash).",
          "Requests and orders: what you send through the design studio, the configurator or the cart, such as room, wishes, budget, city or postcode, the names of files you add, your furniture projects and the products you order.",
          "Technical data: the session cookie that keeps you signed in and the browser type of each session, so you can see and end your sessions.",
          "AI assistant: the text you type into the assistant in the configurator.",
        ] },
        { h: "Why, and on what basis", p: [
          "To prepare quotes, designs and orders and to deliver and install furniture: needed for a contract with you (art. 6(1)(b) GDPR).",
          "To keep your account and projects and to keep the site secure: needed for that contract and our legitimate interest in a safe service (art. 6(1)(f)).",
          "To keep invoices and order records: a legal obligation (art. 6(1)(c)); Dutch tax law requires seven years.",
          "We do not sell your data, do not use it for advertising and do not make automated decisions about you.",
        ] },
        { h: "Who else processes it", p: [
          "Our hosting (Vercel), our database (Turso) and, once connected, our email provider process data on our behalf under a data processing agreement.",
          "The AI assistant sends the text you type to Anthropic to produce an answer. Do not type personal details into it that you do not want to share.",
          "Some of these providers are based in the United States. Transfers are covered by the EU–US Data Privacy Framework or by the European Commission's standard contractual clauses.",
          "Product photos are loaded through our own server, so your IP address is not passed to the supplier.",
        ] },
        { h: "How long we keep it", p: [
          "Your account and projects: until you delete them or ask us to.",
          "Requests without an order: up to two years after the last contact.",
          "Orders and invoices: seven years, as Dutch tax law requires.",
        ] },
        { h: "Cookies and storage in your browser", p: [
          "We use one cookie, smb_session. It is set only when you sign in, keeps you signed in for up to 30 days and is strictly necessary, so it needs no consent.",
          "Your cart and configurator projects are kept in your browser's local storage, and the catalogue menu and a form you haven't sent yet in session storage, so they survive a page reload. This data stays on your device until you clear it.",
          "We use no analytics, advertising or tracking cookies and no third-party trackers. If that changes, we will ask for your consent first.",
        ] },
        { h: "Your rights", p: [
          "You may ask to see, correct or delete your data, to limit or object to its use, and to receive it in a portable format. Write to us and we answer within one month.",
          "You may also complain to the Dutch data protection authority, the Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl), or the authority in your own EU country.",
        ] },
        { h: "Security", p: ["The site is served over HTTPS only, passwords are hashed, sessions can be ended from your account and staff see only what they need for your request."] },
      ],
    },
    nl: {
      title: "Privacy en cookies",
      intro: "In deze verklaring lees je welke persoonsgegevens Strojmebelboed verwerkt als je deze website gebruikt, waarom, en welke rechten je hebt onder de Algemene verordening gegevensbescherming (AVG).",
      sections: [
        { h: "Wie is verantwoordelijk", p: ["Verwerkingsverantwoordelijke is het bedrijf onderaan deze pagina. Voor vragen over je gegevens schrijf je naar het e-mailadres dat daar staat."] },
        { h: "Wat we verzamelen", p: [
          "Account: je naam, e-mailadres, eventueel je telefoonnummer en je wachtwoord (alleen opgeslagen als veilige hash).",
          "Aanvragen en bestellingen: wat je via de ontwerpstudio, de configurator of de winkelwagen stuurt, zoals ruimte, wensen, budget, plaats of postcode, de namen van bestanden die je toevoegt, je meubelprojecten en de producten die je bestelt.",
          "Technische gegevens: de sessiecookie die je ingelogd houdt en het browsertype per sessie, zodat je je sessies kunt zien en beëindigen.",
          "AI-assistent: de tekst die je in de assistent van de configurator typt.",
        ] },
        { h: "Waarom, en op welke grond", p: [
          "Om offertes, ontwerpen en bestellingen te maken en meubels te leveren en te monteren: nodig voor een overeenkomst met jou (art. 6 lid 1 sub b AVG).",
          "Om je account en projecten te bewaren en de site veilig te houden: nodig voor die overeenkomst en ons gerechtvaardigd belang bij een veilige dienst (art. 6 lid 1 sub f).",
          "Om facturen en bestelgegevens te bewaren: een wettelijke plicht (art. 6 lid 1 sub c); de Nederlandse belastingwet vraagt zeven jaar.",
          "We verkopen je gegevens niet, gebruiken ze niet voor advertenties en nemen geen geautomatiseerde besluiten over je.",
        ] },
        { h: "Wie ze nog meer verwerkt", p: [
          "Onze hosting (Vercel), onze database (Turso) en, zodra gekoppeld, onze e-mailprovider verwerken gegevens in onze opdracht onder een verwerkersovereenkomst.",
          "De AI-assistent stuurt de tekst die je typt naar Anthropic om een antwoord te maken. Typ er geen persoonlijke gegevens in die je niet wilt delen.",
          "Sommige van deze partijen zitten in de Verenigde Staten. Doorgifte valt onder het EU-VS Data Privacy Framework of de standaardcontractbepalingen van de Europese Commissie.",
          "Productfoto's laden via onze eigen server, zodat je IP-adres niet naar de leverancier gaat.",
        ] },
        { h: "Hoe lang we ze bewaren", p: [
          "Je account en projecten: tot je ze verwijdert of ons daarom vraagt.",
          "Aanvragen zonder bestelling: tot twee jaar na het laatste contact.",
          "Bestellingen en facturen: zeven jaar, zoals de belastingwet vraagt.",
        ] },
        { h: "Cookies en opslag in je browser", p: [
          "We gebruiken één cookie, smb_session. Die wordt alleen gezet als je inlogt, houdt je tot 30 dagen ingelogd en is strikt noodzakelijk, dus er is geen toestemming voor nodig.",
          "Je winkelwagen en configuratorprojecten staan in de lokale opslag van je browser en het catalogusmenu en een nog niet verstuurd formulier in de sessieopslag, zodat ze een herlaadbeurt overleven. Die gegevens blijven op je apparaat tot je ze wist.",
          "We gebruiken geen analytische, advertentie- of trackingcookies en geen trackers van derden. Verandert dat, dan vragen we eerst je toestemming.",
        ] },
        { h: "Je rechten", p: [
          "Je kunt vragen je gegevens in te zien, te verbeteren of te wissen, het gebruik te beperken of er bezwaar tegen te maken, en ze in een overdraagbaar formaat te krijgen. Schrijf ons; we antwoorden binnen een maand.",
          "Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl) of de toezichthouder in je eigen EU-land.",
        ] },
        { h: "Beveiliging", p: ["De site werkt alleen via HTTPS, wachtwoorden worden gehasht, sessies kun je vanuit je account beëindigen en medewerkers zien alleen wat ze voor je aanvraag nodig hebben."] },
      ],
    },
    es: {
      title: "Privacidad y cookies",
      intro: "Esta declaración explica qué datos personales trata Strojmebelboed cuando usa este sitio, por qué y qué derechos tiene según el Reglamento General de Protección de Datos (RGPD).",
      sections: [
        { h: "Quién es responsable", p: ["El responsable del tratamiento es la empresa indicada al pie de esta página. Para cualquier pregunta sobre sus datos, escriba a la dirección de correo que figura allí."] },
        { h: "Qué recogemos", p: [
          "Cuenta: su nombre, correo electrónico, opcionalmente su teléfono y su contraseña (guardada solo como hash seguro).",
          "Solicitudes y pedidos: lo que envía por el estudio de diseño, el configurador o el carrito, como estancia, deseos, presupuesto, ciudad o código postal, los nombres de los archivos que añade, sus proyectos de muebles y los productos que pide.",
          "Datos técnicos: la cookie de sesión que mantiene su sesión abierta y el tipo de navegador de cada sesión, para que pueda verlas y cerrarlas.",
          "Asistente de IA: el texto que escribe en el asistente del configurador.",
        ] },
        { h: "Por qué y con qué base", p: [
          "Para preparar presupuestos, diseños y pedidos y entregar e instalar muebles: necesario para un contrato con usted (art. 6.1.b RGPD).",
          "Para mantener su cuenta y proyectos y la seguridad del sitio: necesario para ese contrato y nuestro interés legítimo en un servicio seguro (art. 6.1.f).",
          "Para conservar facturas y pedidos: obligación legal (art. 6.1.c); la ley fiscal neerlandesa exige siete años.",
          "No vendemos sus datos, no los usamos para publicidad y no tomamos decisiones automatizadas sobre usted.",
        ] },
        { h: "Quién más los trata", p: [
          "Nuestro alojamiento (Vercel), nuestra base de datos (Turso) y, cuando se conecte, nuestro proveedor de correo tratan datos por encargo nuestro con un contrato de encargado del tratamiento.",
          "El asistente de IA envía el texto que escribe a Anthropic para generar una respuesta. No escriba en él datos personales que no quiera compartir.",
          "Algunos de estos proveedores están en Estados Unidos. Las transferencias se basan en el Marco de Privacidad de Datos UE-EE. UU. o en las cláusulas contractuales tipo de la Comisión Europea.",
          "Las fotos de productos se cargan a través de nuestro servidor, así que su dirección IP no llega al proveedor.",
        ] },
        { h: "Cuánto tiempo los guardamos", p: [
          "Su cuenta y proyectos: hasta que los borre o nos lo pida.",
          "Solicitudes sin pedido: hasta dos años después del último contacto.",
          "Pedidos y facturas: siete años, como exige la ley fiscal.",
        ] },
        { h: "Cookies y almacenamiento en su navegador", p: [
          "Usamos una sola cookie, smb_session. Solo se crea al iniciar sesión, la mantiene abierta hasta 30 días y es estrictamente necesaria, por lo que no requiere consentimiento.",
          "Su carrito y sus proyectos del configurador se guardan en el almacenamiento local del navegador, y el menú del catálogo y un formulario aún no enviado en el almacenamiento de sesión, para que no se pierdan al recargar. Esos datos quedan en su dispositivo hasta que los borre.",
          "No usamos cookies analíticas, publicitarias ni de seguimiento ni rastreadores de terceros. Si eso cambia, le pediremos antes su consentimiento.",
        ] },
        { h: "Sus derechos", p: [
          "Puede pedir acceder a sus datos, corregirlos o borrarlos, limitar u oponerse a su uso y recibirlos en un formato portable. Escríbanos y respondemos en un mes.",
          "También puede reclamar ante la autoridad neerlandesa, la Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl), o la autoridad de su país de la UE.",
        ] },
        { h: "Seguridad", p: ["El sitio solo funciona por HTTPS, las contraseñas se guardan con hash, puede cerrar sesiones desde su cuenta y el personal solo ve lo necesario para su solicitud."] },
      ],
    },
    ru: {
      title: "Конфиденциальность и cookies",
      intro: "Здесь описано, какие персональные данные обрабатывает Strojmebelboed, когда вы пользуетесь сайтом, зачем, и какие у вас есть права по Общему регламенту ЕС о защите данных (GDPR).",
      sections: [
        { h: "Кто отвечает за данные", p: ["Оператор данных — компания, указанная внизу этой страницы. С любыми вопросами о ваших данных пишите на указанный там адрес электронной почты."] },
        { h: "Что мы собираем", p: [
          "Аккаунт: имя, e-mail, по желанию телефон и пароль (хранится только в виде защищённого хеша).",
          "Заявки и заказы: то, что вы отправляете через дизайн-студию, конструктор или корзину — комната, пожелания, бюджет, город или индекс, названия добавленных файлов, ваши проекты мебели и заказанные товары.",
          "Технические данные: cookie сессии, который держит вас в аккаунте, и тип браузера для каждой сессии, чтобы вы могли видеть и завершать свои сессии.",
          "ИИ-помощник: текст, который вы вводите в помощника в конструкторе.",
        ] },
        { h: "Зачем и на каком основании", p: [
          "Чтобы готовить расчёты, проекты и заказы, доставлять и монтировать мебель: это нужно для договора с вами (ст. 6(1)(b) GDPR).",
          "Чтобы хранить ваш аккаунт и проекты и защищать сайт: это нужно для договора и для нашего законного интереса в безопасном сервисе (ст. 6(1)(f)).",
          "Чтобы хранить счета и данные заказов: это обязанность по закону (ст. 6(1)(c)); налоговое право Нидерландов требует семь лет.",
          "Мы не продаём ваши данные, не используем их для рекламы и не принимаем о вас автоматических решений.",
        ] },
        { h: "Кто ещё обрабатывает данные", p: [
          "Наш хостинг (Vercel), база данных (Turso) и, после подключения, почтовый сервис обрабатывают данные по нашему поручению на основании договора об обработке.",
          "ИИ-помощник отправляет введённый вами текст в Anthropic, чтобы получить ответ. Не вводите туда личные данные, которыми не хотите делиться.",
          "Часть этих компаний находится в США. Передача данных идёт по рамочному соглашению ЕС–США о защите данных (Data Privacy Framework) или по стандартным договорным условиям Европейской комиссии.",
          "Фото товаров загружаются через наш сервер, поэтому ваш IP-адрес поставщику не передаётся.",
        ] },
        { h: "Сколько мы храним данные", p: [
          "Аккаунт и проекты: пока вы их не удалите или не попросите нас об этом.",
          "Заявки без заказа: до двух лет после последнего контакта.",
          "Заказы и счета: семь лет, как требует налоговое право.",
        ] },
        { h: "Cookies и хранилище в браузере", p: [
          "Мы используем один cookie — smb_session. Он ставится только при входе в аккаунт, держит вас в аккаунте до 30 дней и строго необходим, поэтому согласия на него не требуется.",
          "Корзина и проекты конструктора хранятся в локальном хранилище браузера, а меню каталога и ещё не отправленная форма — в хранилище сессии, чтобы не пропадать при перезагрузке страницы. Эти данные остаются на вашем устройстве, пока вы их не очистите.",
          "Мы не используем аналитические, рекламные и отслеживающие cookies и сторонние трекеры. Если это изменится, мы сначала спросим ваше согласие.",
        ] },
        { h: "Ваши права", p: [
          "Вы можете запросить доступ к своим данным, исправить или удалить их, ограничить их использование или возразить против него и получить их в переносимом формате. Напишите нам — мы ответим в течение месяца.",
          "Вы также можете подать жалобу в нидерландский надзорный орган Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl) или в надзорный орган своей страны ЕС.",
        ] },
        { h: "Безопасность", p: ["Сайт работает только по HTTPS, пароли хранятся в виде хеша, сессии можно завершить из аккаунта, а сотрудники видят только то, что нужно для вашей заявки."] },
      ],
    },
  },

  terms: {
    en: {
      title: "Terms of sale",
      intro: "These terms apply to every quote, order and contract between Strojmebelboed and its customers. If you buy as a consumer, the mandatory protection of Dutch and EU consumer law always applies, whatever these terms say.",
      sections: [
        { h: "1. Quotes and prices", p: [
          "Prices on the site and in the configurator include 21% Dutch VAT. Configurator prices are estimates: the binding price is the one in our written quote after the design has been checked.",
          "A quote is valid for the period stated in it. Obvious mistakes in a price or a description do not bind us.",
        ] },
        { h: "2. The contract", p: [
          "For catalogue products the contract is made when we confirm your order by email.",
          "For made-to-measure furniture (configurator projects and design-studio projects) the contract is made when you approve the final design and quote in writing. The approved design, sizes, materials and price are what we make and deliver.",
        ] },
        { h: "3. Measurements", p: [
          "Before production we measure on site or check the sizes you give us. If we produce from sizes you supplied and they turn out to be wrong, the cost of changes is yours.",
          "Natural materials and decors can differ slightly from photos and samples in colour and grain. This is not a defect.",
        ] },
        { h: "4. Payment", p: ["The payment terms, including any advance payment, are stated in the quote and the order confirmation. A consumer never has to pay more than 50% in advance."] },
        { h: "5. Delivery and installation", p: [
          "We deliver and install in the Netherlands; other EU countries by agreement. Delivery times are estimates. If we are much later than agreed, you may set us a reasonable final deadline and, if we miss it, cancel the contract.",
          "Make sure the room is accessible and ready on the agreed day: walls finished, floor laid and enough space to work.",
          "The risk of the goods passes to you when they are delivered.",
        ] },
        { h: "6. Warranty and complaints", p: [
          "You are entitled to furniture that is fit for normal use and as agreed (statutory conformity, art. 7:17 of the Dutch Civil Code).",
          "Check the delivery when it arrives and report visible damage within two working days. Report other defects within two months of discovering them, with photos if you can. We repair or replace, and if that is not possible we refund or reduce the price.",
          "The warranty does not cover wear, damage from misuse, moisture or heat, or changes made by others.",
        ] },
        { h: "7. Right of withdrawal", p: ["For catalogue products you have a 14-day right of withdrawal, described on the Right of withdrawal page. It does not apply to furniture made to your specifications or boards cut to your sizes."] },
        { h: "8. Liability", p: ["Our liability is limited to the value of the order and to direct damage, unless the damage was caused by intent or gross negligence. This does not limit your statutory rights as a consumer."] },
        { h: "9. Disputes", p: ["Dutch law applies. If you are a consumer living in another EU country, you keep the protection of your own country's mandatory law. Tell us first: most problems are solved directly. Otherwise the competent Dutch court decides, unless the law gives a consumer the right to go to their own court."] },
      ],
    },
    nl: {
      title: "Algemene voorwaarden",
      intro: "Deze voorwaarden gelden voor elke offerte, bestelling en overeenkomst tussen Strojmebelboed en haar klanten. Koop je als consument, dan geldt altijd de dwingende bescherming van het Nederlandse en Europese consumentenrecht, wat hier ook staat.",
      sections: [
        { h: "1. Offertes en prijzen", p: [
          "Prijzen op de site en in de configurator zijn inclusief 21% btw. Configuratorprijzen zijn een indicatie: bindend is de prijs in onze schriftelijke offerte nadat het ontwerp is gecontroleerd.",
          "Een offerte is geldig gedurende de termijn die erin staat. Kennelijke fouten in een prijs of omschrijving binden ons niet.",
        ] },
        { h: "2. De overeenkomst", p: [
          "Voor catalogusproducten komt de overeenkomst tot stand als we je bestelling per e-mail bevestigen.",
          "Voor maatmeubels (configurator- en ontwerpstudioprojecten) komt de overeenkomst tot stand als je het definitieve ontwerp en de offerte schriftelijk goedkeurt. Het goedgekeurde ontwerp, de maten, materialen en prijs zijn wat we maken en leveren.",
        ] },
        { h: "3. Maten", p: [
          "Voor de productie meten we ter plaatse in of controleren we de maten die je opgeeft. Produceren we op maten die jij hebt aangeleverd en blijken die niet te kloppen, dan zijn de kosten van aanpassingen voor jou.",
          "Natuurlijke materialen en decors kunnen in kleur en tekening iets afwijken van foto's en stalen. Dat is geen gebrek.",
        ] },
        { h: "4. Betaling", p: ["De betalingsvoorwaarden, inclusief een eventuele aanbetaling, staan in de offerte en de orderbevestiging. Een consument hoeft nooit meer dan 50% vooruit te betalen."] },
        { h: "5. Levering en montage", p: [
          "We leveren en monteren in Nederland; andere EU-landen in overleg. Levertijden zijn een indicatie. Zijn we veel later dan afgesproken, dan kun je ons een redelijke laatste termijn geven en, als we die missen, de overeenkomst ontbinden.",
          "Zorg dat de ruimte op de afgesproken dag bereikbaar en klaar is: wanden af, vloer gelegd en genoeg ruimte om te werken.",
          "Het risico van de goederen gaat bij aflevering op jou over.",
        ] },
        { h: "6. Garantie en klachten", p: [
          "Je hebt recht op meubels die geschikt zijn voor normaal gebruik en zijn zoals afgesproken (wettelijke conformiteit, art. 7:17 BW).",
          "Controleer de levering bij aankomst en meld zichtbare schade binnen twee werkdagen. Meld andere gebreken binnen twee maanden na ontdekking, zo mogelijk met foto's. We herstellen of vervangen, en als dat niet kan, betalen we terug of verlagen we de prijs.",
          "De garantie geldt niet voor slijtage, schade door verkeerd gebruik, vocht of hitte, of wijzigingen door anderen.",
        ] },
        { h: "7. Herroepingsrecht", p: ["Voor catalogusproducten heb je 14 dagen herroepingsrecht, zie de pagina Herroepingsrecht. Het geldt niet voor meubels die naar jouw specificaties zijn gemaakt of platen die op jouw maten zijn gezaagd."] },
        { h: "8. Aansprakelijkheid", p: ["Onze aansprakelijkheid is beperkt tot de waarde van de bestelling en tot directe schade, tenzij de schade door opzet of grove nalatigheid is ontstaan. Dit beperkt je wettelijke rechten als consument niet."] },
        { h: "9. Geschillen", p: ["Nederlands recht is van toepassing. Woon je als consument in een ander EU-land, dan houd je de bescherming van het dwingende recht van je eigen land. Meld een probleem eerst bij ons: de meeste problemen lossen we direct op. Anders beslist de bevoegde Nederlandse rechter, tenzij de wet een consument het recht geeft naar de rechter in zijn eigen woonplaats te gaan."] },
      ],
    },
    es: {
      title: "Condiciones de venta",
      intro: "Estas condiciones se aplican a todo presupuesto, pedido y contrato entre Strojmebelboed y sus clientes. Si compra como consumidor, siempre se aplica la protección imperativa del derecho de consumo neerlandés y europeo, digan lo que digan estas condiciones.",
      sections: [
        { h: "1. Presupuestos y precios", p: [
          "Los precios del sitio y del configurador incluyen el 21% de IVA neerlandés. Los precios del configurador son orientativos: el precio vinculante es el de nuestro presupuesto escrito tras revisar el diseño.",
          "Un presupuesto es válido durante el plazo que indica. Los errores evidentes en un precio o descripción no nos obligan.",
        ] },
        { h: "2. El contrato", p: [
          "Para productos del catálogo, el contrato se forma cuando confirmamos su pedido por correo.",
          "Para muebles a medida (proyectos del configurador y del estudio de diseño), el contrato se forma cuando aprueba por escrito el diseño final y el presupuesto. El diseño, las medidas, los materiales y el precio aprobados son lo que fabricamos y entregamos.",
        ] },
        { h: "3. Medidas", p: [
          "Antes de fabricar medimos en el lugar o comprobamos las medidas que nos da. Si fabricamos con medidas que usted facilitó y resultan erróneas, el coste de los cambios corre de su cuenta.",
          "Los materiales naturales y los decorados pueden diferir ligeramente en color y veta de fotos y muestras. No es un defecto.",
        ] },
        { h: "4. Pago", p: ["Las condiciones de pago, incluido un posible anticipo, figuran en el presupuesto y en la confirmación del pedido. Un consumidor nunca tiene que pagar por adelantado más del 50%."] },
        { h: "5. Entrega e instalación", p: [
          "Entregamos e instalamos en los Países Bajos; otros países de la UE previo acuerdo. Los plazos son orientativos. Si nos retrasamos mucho respecto a lo acordado, puede fijarnos un último plazo razonable y, si no lo cumplimos, resolver el contrato.",
          "Asegúrese de que la estancia esté accesible y lista el día acordado: paredes terminadas, suelo colocado y espacio para trabajar.",
          "El riesgo de los bienes pasa a usted en la entrega.",
        ] },
        { h: "6. Garantía y reclamaciones", p: [
          "Tiene derecho a muebles aptos para un uso normal y conformes a lo acordado (conformidad legal, art. 7:17 del Código Civil neerlandés).",
          "Revise la entrega al recibirla y comunique los daños visibles en dos días hábiles. Comunique otros defectos en los dos meses siguientes a descubrirlos, con fotos si puede. Reparamos o sustituimos y, si no es posible, reembolsamos o rebajamos el precio.",
          "La garantía no cubre el desgaste, los daños por mal uso, humedad o calor, ni los cambios hechos por terceros.",
        ] },
        { h: "7. Derecho de desistimiento", p: ["Para productos del catálogo tiene 14 días de desistimiento, descritos en la página Derecho de desistimiento. No se aplica a muebles fabricados según sus especificaciones ni a tableros cortados a sus medidas."] },
        { h: "8. Responsabilidad", p: ["Nuestra responsabilidad se limita al valor del pedido y a los daños directos, salvo dolo o negligencia grave. Esto no limita sus derechos legales como consumidor."] },
        { h: "9. Litigios", p: ["Se aplica el derecho neerlandés. Si es consumidor y vive en otro país de la UE, conserva la protección del derecho imperativo de su país. Díganos primero el problema: la mayoría se resuelven directamente. Si no, decide el tribunal neerlandés competente, salvo que la ley dé al consumidor derecho a acudir a su propio tribunal."] },
      ],
    },
    ru: {
      title: "Условия продажи",
      intro: "Эти условия действуют для любого расчёта, заказа и договора между Strojmebelboed и клиентами. Если вы покупаете как потребитель, всегда действует обязательная защита потребительского права Нидерландов и ЕС, что бы ни было написано здесь.",
      sections: [
        { h: "1. Расчёты и цены", p: [
          "Цены на сайте и в конструкторе включают 21% НДС Нидерландов. Цены конструктора ориентировочные: обязательна цена из нашего письменного расчёта после проверки проекта.",
          "Расчёт действует в течение указанного в нём срока. Очевидные ошибки в цене или описании нас не обязывают.",
        ] },
        { h: "2. Договор", p: [
          "Для товаров каталога договор заключается, когда мы подтверждаем ваш заказ по e-mail.",
          "Для мебели на заказ (проекты конструктора и дизайн-студии) договор заключается, когда вы письменно утверждаете окончательный проект и расчёт. Мы изготавливаем и поставляем именно утверждённый проект, размеры, материалы и цену.",
        ] },
        { h: "3. Замеры", p: [
          "Перед производством мы делаем замер на месте или проверяем размеры, которые вы дали. Если мы изготовили мебель по вашим размерам и они оказались неверными, переделка оплачивается вами.",
          "Натуральные материалы и декоры могут немного отличаться по цвету и рисунку от фото и образцов. Это не дефект.",
        ] },
        { h: "4. Оплата", p: ["Условия оплаты, в том числе предоплата, указаны в расчёте и подтверждении заказа. Потребитель никогда не обязан платить вперёд больше 50%."] },
        { h: "5. Доставка и монтаж", p: [
          "Мы доставляем и монтируем в Нидерландах, в другие страны ЕС — по договорённости. Сроки ориентировочные. Если мы сильно опаздываем, вы можете назначить нам разумный последний срок и, если мы его пропустим, расторгнуть договор.",
          "К назначенному дню помещение должно быть доступно и готово: стены отделаны, пол уложен, есть место для работы.",
          "Риск случайной гибели товара переходит к вам в момент доставки.",
        ] },
        { h: "6. Гарантия и претензии", p: [
          "Вы имеете право на мебель, пригодную для обычного использования и соответствующую договорённости (законное соответствие, ст. 7:17 Гражданского кодекса Нидерландов).",
          "Проверьте доставку при получении и сообщите о видимых повреждениях в течение двух рабочих дней. О других дефектах сообщайте в течение двух месяцев после обнаружения, по возможности с фото. Мы ремонтируем или заменяем, а если это невозможно — возвращаем деньги или снижаем цену.",
          "Гарантия не распространяется на износ, повреждения из-за неправильного использования, влаги или жара и на переделки третьими лицами.",
        ] },
        { h: "7. Право на отказ", p: ["Для товаров каталога действует право отказаться от покупки в течение 14 дней — подробно на странице «Право на отказ». Оно не распространяется на мебель, изготовленную по вашим параметрам, и на плиты, распиленные по вашим размерам."] },
        { h: "8. Ответственность", p: ["Наша ответственность ограничена стоимостью заказа и прямым ущербом, кроме случаев умысла или грубой небрежности. Это не ограничивает ваши законные права как потребителя."] },
        { h: "9. Споры", p: ["Применяется право Нидерландов. Если вы потребитель и живёте в другой стране ЕС, за вами сохраняется защита обязательного права вашей страны. Сначала сообщите о проблеме нам: большинство вопросов решается напрямую. Иначе спор решает компетентный суд Нидерландов, если закон не даёт потребителю права обратиться в суд по месту жительства."] },
      ],
    },
  },

  withdrawal: {
    en: {
      title: "Right of withdrawal",
      intro: "When you buy catalogue products online as a consumer, you may cancel the purchase within 14 days without giving a reason.",
      sections: [
        { h: "The period", p: ["The 14 days start on the day after you, or someone you name, receive the products. If an order comes in several deliveries, they start after the last one."] },
        { h: "How to withdraw", p: ["Tell us clearly within the period, by email to the address at the bottom of this page. You may use the model form below, but you do not have to. Sending your message before the period ends is enough."] },
        { h: "What happens next", p: [
          "We refund everything you paid, including the standard delivery cost, within 14 days of receiving your message, by the same payment method. We may wait with the refund until we have the products back or you show that you have sent them.",
          "Send the products back within 14 days after withdrawing, complete and in their original packaging where possible. You pay the direct cost of returning them; for boards and other large items we tell you that cost in advance.",
          "You may handle and inspect the products as you would in a shop. If you use them beyond that, we may deduct their loss in value.",
        ] },
        { h: "When there is no right of withdrawal", p: [
          "Furniture made to your specifications: everything ordered through the configurator or the design studio.",
          "Boards, worktops and other materials cut, edged or drilled to your sizes.",
          "Installation work that has been fully carried out with your express consent.",
        ] },
      ],
      form: { h: "Model withdrawal form", lines: [
        "To: Strojmebelboed (address and email at the bottom of this page)",
        "I/We hereby give notice that I/we withdraw from my/our contract for the following goods:",
        "Ordered on / received on:",
        "Order number:",
        "Name(s) of consumer(s):",
        "Address of consumer(s):",
        "Signature (only if this form is sent on paper):",
        "Date:",
      ] },
    },
    nl: {
      title: "Herroepingsrecht",
      intro: "Koop je als consument online catalogusproducten, dan kun je de aankoop binnen 14 dagen zonder opgave van reden ongedaan maken.",
      sections: [
        { h: "De termijn", p: ["De 14 dagen gaan in op de dag nadat jij, of iemand die je aanwijst, de producten ontvangt. Komt een bestelling in meerdere leveringen, dan gaan ze in na de laatste."] },
        { h: "Hoe je herroept", p: ["Laat het ons binnen de termijn duidelijk weten per e-mail aan het adres onderaan deze pagina. Je mag het modelformulier hieronder gebruiken, maar dat hoeft niet. Het is genoeg als je bericht vóór het einde van de termijn is verstuurd."] },
        { h: "Wat er daarna gebeurt", p: [
          "We betalen alles wat je hebt betaald, inclusief de standaard bezorgkosten, binnen 14 dagen na je bericht terug, via dezelfde betaalmethode. We mogen wachten tot we de producten terug hebben of je aantoont dat je ze hebt verzonden.",
          "Stuur de producten binnen 14 dagen na de herroeping terug, compleet en zo mogelijk in de originele verpakking. De directe kosten van terugzenden zijn voor jou; voor platen en andere grote artikelen noemen we die kosten vooraf.",
          "Je mag de producten hanteren en bekijken zoals in een winkel. Gebruik je ze verder, dan mogen we de waardevermindering inhouden.",
        ] },
        { h: "Wanneer er geen herroepingsrecht is", p: [
          "Meubels die naar jouw specificaties zijn gemaakt: alles wat je via de configurator of de ontwerpstudio bestelt.",
          "Platen, werkbladen en ander materiaal dat op jouw maten is gezaagd, gekant of geboord.",
          "Montagewerk dat met jouw uitdrukkelijke toestemming volledig is uitgevoerd.",
        ] },
      ],
      form: { h: "Modelformulier voor herroeping", lines: [
        "Aan: Strojmebelboed (adres en e-mail onderaan deze pagina)",
        "Ik/Wij deel/delen u hierbij mede dat ik/wij onze overeenkomst betreffende de verkoop van de volgende producten herroep/herroepen:",
        "Besteld op / ontvangen op:",
        "Bestelnummer:",
        "Naam/Namen consument(en):",
        "Adres consument(en):",
        "Handtekening (alleen als dit formulier op papier wordt verstuurd):",
        "Datum:",
      ] },
    },
    es: {
      title: "Derecho de desistimiento",
      intro: "Si compra productos del catálogo en línea como consumidor, puede desistir de la compra en 14 días sin dar ningún motivo.",
      sections: [
        { h: "El plazo", p: ["Los 14 días empiezan el día siguiente a que usted, o la persona que indique, reciba los productos. Si un pedido llega en varias entregas, empiezan tras la última."] },
        { h: "Cómo desistir", p: ["Comuníquenoslo claramente dentro del plazo por correo a la dirección que figura al pie de esta página. Puede usar el formulario modelo de abajo, pero no es obligatorio. Basta con enviar su mensaje antes de que acabe el plazo."] },
        { h: "Qué pasa después", p: [
          "Le devolvemos todo lo pagado, incluidos los gastos de envío estándar, en los 14 días siguientes a recibir su mensaje, por el mismo medio de pago. Podemos esperar a recibir los productos o a que demuestre que los ha enviado.",
          "Devuelva los productos en los 14 días siguientes al desistimiento, completos y, si es posible, en su embalaje original. Los costes directos de devolución corren de su cuenta; para tableros y otros artículos grandes se los indicamos antes.",
          "Puede manipular y examinar los productos como en una tienda. Si los usa más allá de eso, podemos descontar su pérdida de valor.",
        ] },
        { h: "Cuándo no hay derecho de desistimiento", p: [
          "Muebles fabricados según sus especificaciones: todo lo pedido por el configurador o el estudio de diseño.",
          "Tableros, encimeras y otros materiales cortados, canteados o taladrados a sus medidas.",
          "Trabajos de instalación ya realizados por completo con su consentimiento expreso.",
        ] },
      ],
      form: { h: "Formulario modelo de desistimiento", lines: [
        "A la atención de: Strojmebelboed (dirección y correo al pie de esta página)",
        "Por la presente le comunico/comunicamos que desisto/desistimos de mi/nuestro contrato de venta de los siguientes bienes:",
        "Pedido el / recibido el:",
        "Número de pedido:",
        "Nombre del consumidor o consumidores:",
        "Domicilio del consumidor o consumidores:",
        "Firma (solo si el formulario se presenta en papel):",
        "Fecha:",
      ] },
    },
    ru: {
      title: "Право на отказ от покупки",
      intro: "Если вы как потребитель покупаете товары каталога онлайн, вы можете отказаться от покупки в течение 14 дней без объяснения причин.",
      sections: [
        { h: "Срок", p: ["14 дней отсчитываются со дня, следующего за получением товаров вами или указанным вами человеком. Если заказ приходит несколькими доставками — после последней."] },
        { h: "Как отказаться", p: ["Сообщите нам об этом ясно в пределах срока, письмом на адрес, указанный внизу этой страницы. Можно использовать образец формы ниже, но это не обязательно. Достаточно отправить сообщение до окончания срока."] },
        { h: "Что дальше", p: [
          "Мы вернём всё, что вы заплатили, включая стандартную доставку, в течение 14 дней после получения вашего сообщения тем же способом оплаты. Мы можем вернуть деньги после того, как получим товары или вы покажете, что отправили их.",
          "Верните товары в течение 14 дней после отказа, в комплекте и по возможности в оригинальной упаковке. Прямые расходы на возврат оплачиваете вы; для плит и других крупных товаров мы назовём их заранее.",
          "Вы можете осматривать и проверять товары так, как в магазине. Если вы использовали их сверх этого, мы можем удержать сумму потери стоимости.",
        ] },
        { h: "Когда права на отказ нет", p: [
          "Мебель, изготовленная по вашим параметрам: всё, что заказано через конструктор или дизайн-студию.",
          "Плиты, столешницы и другие материалы, распиленные, окромлённые или просверленные по вашим размерам.",
          "Монтажные работы, полностью выполненные с вашего явного согласия.",
        ] },
      ],
      form: { h: "Образец формы отказа", lines: [
        "Кому: Strojmebelboed (адрес и e-mail внизу этой страницы)",
        "Настоящим я/мы сообщаю/сообщаем об отказе от договора купли-продажи следующих товаров:",
        "Дата заказа / дата получения:",
        "Номер заказа:",
        "Имя (имена) потребителя (потребителей):",
        "Адрес потребителя (потребителей):",
        "Подпись (только если форма отправляется на бумаге):",
        "Дата:",
      ] },
    },
  },
};
