// Email texts in the four site languages, and one shared layout.
import type { Locale } from "@/i18n/dict";

type L = Locale;
const pick = <T,>(m: Record<L, T>, l: string): T => m[(l in m ? l : "nl") as L];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(o: { lang: string; heading: string; paragraphs: string[]; button?: { href: string; label: string }; footnote?: string }) {
  const p = o.paragraphs.map((x) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3d3d3a">${esc(x)}</p>`).join("");
  const btn = o.button
    ? `<p style="margin:24px 0"><a href="${esc(o.button.href)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:14px 24px;border-radius:999px">${esc(o.button.label)}</a></p>`
    : "";
  const foot = o.footnote ? `<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#8a8a85">${esc(o.footnote)}</p>` : "";
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f6f6f4;font-family:Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f6f4;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 8px 16px;font-size:17px;font-weight:700;color:#111">strojmebel<span style="color:#b0814f">boed</span></td></tr>
<tr><td style="background:#fff;border-radius:20px;padding:32px 28px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;color:#111;letter-spacing:-0.02em">${esc(o.heading)}</h1>${p}${btn}${foot}
</td></tr>
<tr><td style="padding:16px 8px;font-size:12px;color:#8a8a85">Strojmebelboed · Nederland</td></tr>
</table></td></tr></table></body></html>`;
}

const text = (heading: string, paragraphs: string[], link?: string, foot?: string) => [heading, "", ...paragraphs, ...(link ? ["", link] : []), ...(foot ? ["", foot] : [])].join("\n");

// ---- password reset
const RESET = {
  en: { subject: "Reset your password", h: "Reset your password", p: "We received a request to set a new password for your Strojmebelboed account. The link works for one hour and only once.", b: "Set a new password", f: "If you didn't ask for this, ignore this email: your password stays the same." },
  nl: { subject: "Wachtwoord opnieuw instellen", h: "Wachtwoord opnieuw instellen", p: "We hebben een verzoek ontvangen om een nieuw wachtwoord in te stellen voor uw Strojmebelboed-account. De link werkt één uur en één keer.", b: "Nieuw wachtwoord instellen", f: "Heeft u dit niet aangevraagd? Negeer deze e-mail: uw wachtwoord blijft hetzelfde." },
  es: { subject: "Restablecer su contraseña", h: "Restablecer su contraseña", p: "Hemos recibido una solicitud para establecer una nueva contraseña en su cuenta de Strojmebelboed. El enlace funciona durante una hora y una sola vez.", b: "Establecer nueva contraseña", f: "Si no lo ha solicitado, ignore este correo: su contraseña no cambia." },
  ru: { subject: "Восстановление пароля", h: "Восстановление пароля", p: "Мы получили запрос на смену пароля для вашего аккаунта Strojmebelboed. Ссылка действует один час и только один раз.", b: "Задать новый пароль", f: "Если вы ничего не запрашивали, просто проигнорируйте письмо: пароль останется прежним." },
};
export function resetMail(lang: string, link: string) {
  const t = pick(RESET, lang);
  return { subject: t.subject, html: layout({ lang, heading: t.h, paragraphs: [t.p], button: { href: link, label: t.b }, footnote: t.f }), text: text(t.h, [t.p], link, t.f) };
}

// ---- request received (to the client)
const KIND = {
  en: { configurator: "your configurator project", studio: "your design studio brief", order: "your catalogue order", request: "your request" },
  nl: { configurator: "uw configuratorproject", studio: "uw briefing voor de ontwerpstudio", order: "uw catalogusbestelling", request: "uw aanvraag" },
  es: { configurator: "su proyecto del configurador", studio: "su encargo al estudio de diseño", order: "su pedido del catálogo", request: "su solicitud" },
  ru: { configurator: "ваш проект из конструктора", studio: "вашу заявку в дизайн-студию", order: "ваш заказ из каталога", request: "вашу заявку" },
};
const RECEIVED = {
  en: { subject: "We received your request", h: "Thank you, {name}", p: "We received {kind}. A designer will contact you within one working day.", p2: "You can follow the status in your account.", b: "Open my account", f: "Didn't send anything? Reply to this email and we will remove your details." },
  nl: { subject: "We hebben uw aanvraag ontvangen", h: "Dank u, {name}", p: "We hebben {kind} ontvangen. Een ontwerper neemt binnen één werkdag contact met u op.", p2: "De status volgt u in uw account.", b: "Naar mijn account", f: "Niets verstuurd? Beantwoord deze e-mail en we verwijderen uw gegevens." },
  es: { subject: "Hemos recibido su solicitud", h: "Gracias, {name}", p: "Hemos recibido {kind}. Un diseñador se pondrá en contacto en un día laborable.", p2: "Puede seguir el estado en su cuenta.", b: "Abrir mi cuenta", f: "¿No ha enviado nada? Responda a este correo y eliminaremos sus datos." },
  ru: { subject: "Мы получили вашу заявку", h: "Спасибо, {name}", p: "Мы получили {kind}. Дизайнер свяжется с вами в течение одного рабочего дня.", p2: "Статус можно отслеживать в личном кабинете.", b: "Открыть кабинет", f: "Ничего не отправляли? Ответьте на это письмо, и мы удалим ваши данные." },
};
const REF = { en: "Request number", nl: "Aanvraagnummer", es: "Número de solicitud", ru: "Номер заявки" };
export function receivedMail(lang: string, name: string, kind: keyof (typeof KIND)["en"], ref: string, accountLink: string) {
  const t = pick(RECEIVED, lang);
  const h = t.h.replace("{name}", name);
  const p = `${t.p.replace("{kind}", pick(KIND, lang)[kind])} ${pick(REF, lang)}: ${ref}.`;
  return { subject: t.subject, html: layout({ lang, heading: h, paragraphs: [p, t.p2], button: { href: accountLink, label: t.b }, footnote: t.f }), text: text(h, [p, t.p2], accountLink, t.f) };
}

// ---- status changed (to the client)
const STATUS = {
  en: { in_progress: "A designer is working on your request.", waiting_client: "We need your answer to continue. Your designer will contact you, or reply to this email.", done: "Your request is complete.", cancelled: "Your request was cancelled. If this is a mistake, reply to this email." },
  nl: { in_progress: "Een ontwerper werkt aan uw aanvraag.", waiting_client: "We hebben uw antwoord nodig om verder te gaan. Uw ontwerper neemt contact op, of beantwoord deze e-mail.", done: "Uw aanvraag is afgerond.", cancelled: "Uw aanvraag is geannuleerd. Is dit een vergissing? Beantwoord deze e-mail." },
  es: { in_progress: "Un diseñador está trabajando en su solicitud.", waiting_client: "Necesitamos su respuesta para continuar. Su diseñador le contactará, o responda a este correo.", done: "Su solicitud está completada.", cancelled: "Su solicitud ha sido cancelada. Si es un error, responda a este correo." },
  ru: { in_progress: "Дизайнер взял вашу заявку в работу.", waiting_client: "Чтобы продолжить, нам нужен ваш ответ. Дизайнер свяжется с вами, или просто ответьте на это письмо.", done: "Ваша заявка выполнена.", cancelled: "Ваша заявка отменена. Если это ошибка, ответьте на это письмо." },
};
const STATUS_SUBJ = { en: "Update on your request", nl: "Update over uw aanvraag", es: "Novedades sobre su solicitud", ru: "Новости по вашей заявке" };
const OPEN = { en: "Open my account", nl: "Naar mijn account", es: "Abrir mi cuenta", ru: "Открыть кабинет" };
export const NOTIFY_STATUSES = ["in_progress", "waiting_client", "done", "cancelled"] as const;
const HELLO = { en: "Hello {name},", nl: "Beste {name},", es: "Hola, {name}:", ru: "Здравствуйте, {name}!" };
export function statusMail(lang: string, name: string, status: (typeof NOTIFY_STATUSES)[number], accountLink: string) {
  const subject = pick(STATUS_SUBJ, lang);
  const paragraphs = [pick(HELLO, lang).replace("{name}", name), pick(STATUS, lang)[status]];
  return { subject, html: layout({ lang, heading: subject, paragraphs, button: { href: accountLink, label: pick(OPEN, lang) } }), text: text(subject, paragraphs, accountLink) };
}

// ---- new request (to staff)
const STAFF = {
  en: { subject: "New request: {kind} from {name}", h: "New request", b: "Open in staff panel" },
  nl: { subject: "Nieuwe aanvraag: {kind} van {name}", h: "Nieuwe aanvraag", b: "Openen in medewerkerspaneel" },
  es: { subject: "Nueva solicitud: {kind} de {name}", h: "Nueva solicitud", b: "Abrir en el panel" },
  ru: { subject: "Новая заявка: {kind} от {name}", h: "Новая заявка", b: "Открыть в панели" },
};
const KIND_SHORT = {
  en: { configurator: "configurator", studio: "design studio", order: "catalogue order", request: "request" },
  nl: { configurator: "configurator", studio: "ontwerpstudio", order: "catalogusbestelling", request: "aanvraag" },
  es: { configurator: "configurador", studio: "estudio de diseño", order: "pedido del catálogo", request: "solicitud" },
  ru: { configurator: "конструктор", studio: "дизайн-студия", order: "заказ из каталога", request: "заявка" },
};
export function staffMail(lang: string, r: { kind: keyof (typeof KIND)["en"]; name: string; email: string; phone?: string | null; message?: string | null; topic?: string | null }, link: string) {
  const t = pick(STAFF, lang);
  const subject = t.subject.replace("{kind}", r.topic ?? pick(KIND_SHORT, lang)[r.kind]).replace("{name}", r.name);
  const lines = [`${r.name} · ${r.email}${r.phone ? ` · ${r.phone}` : ""}`, ...(r.message ? [r.message.slice(0, 600)] : [])];
  return { subject, html: layout({ lang, heading: t.h, paragraphs: lines, button: { href: link, label: t.b } }), text: text(t.h, lines, link) };
}
