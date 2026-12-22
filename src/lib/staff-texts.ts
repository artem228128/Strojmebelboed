import type { Locale } from "@/i18n/dict";
import type { NextStep, RequestPatch } from "./server/repo";

interface Texts {
  today: string; mine: string; everyone: string;
  groups: Record<"fresh" | "overdue" | "today" | "later" | "undated", string>; clear: string;
  reply: string; call: string; open: string; moveTo: string; tomorrow: string; move: string;
  next: string; steps: Record<NextStep, string>; note: string; due: string; saveStep: string;
  history: string; fields: Record<keyof RequestPatch, string>; none: string; system: string;
  reason: string; ref: string; postcode: string; company: string; choices: string; missing: string; from: string;
}

const T: Record<Locale, Texts> = {
  nl: {
    today: "Vandaag", mine: "Van mij en vrij", everyone: "Van iedereen",
    groups: { fresh: "Nieuw, nog geen antwoord", overdue: "Te laat", today: "Vandaag", later: "Later", undated: "Zonder datum" }, clear: "Alles is afgehandeld.",
    reply: "Mailen", call: "Bellen", open: "Openen", moveTo: "Verzetten naar", tomorrow: "Morgen", move: "Verzetten",
    next: "Volgende stap", steps: { contact: "Contact opnemen", measure: "Inmeten plannen", design: "Ontwerp maken", offer: "Offerte sturen", wait_client: "Wachten op klant", other: "Anders" }, note: "Notitie", due: "Uiterlijk", saveStep: "Stap opslaan",
    history: "Geschiedenis", fields: { status: "Status", assignee_id: "Behandelaar", next_step: "Volgende stap", next_note: "Notitie", due_on: "Datum", close_reason: "Reden" }, none: "leeg", system: "Systeem",
    reason: "Reden of toelichting", ref: "Nummer", postcode: "Postcode", company: "Bedrijf", choices: "Gevraagd", missing: "niet meer in de catalogus", from: "Verstuurd vanaf",
  },
  en: {
    today: "Today", mine: "Mine and unassigned", everyone: "Everyone's",
    groups: { fresh: "New, not answered yet", overdue: "Overdue", today: "Today", later: "Later", undated: "No date" }, clear: "Everything is done.",
    reply: "Email", call: "Call", open: "Open", moveTo: "Move to", tomorrow: "Tomorrow", move: "Move",
    next: "Next step", steps: { contact: "Contact the client", measure: "Plan the measuring", design: "Make the design", offer: "Send the offer", wait_client: "Wait for the client", other: "Other" }, note: "Note", due: "Due", saveStep: "Save step",
    history: "History", fields: { status: "Status", assignee_id: "Assignee", next_step: "Next step", next_note: "Note", due_on: "Date", close_reason: "Reason" }, none: "empty", system: "System",
    reason: "Reason or comment", ref: "Number", postcode: "Postcode", company: "Company", choices: "Asked for", missing: "no longer in the catalogue", from: "Sent from",
  },
  es: {
    today: "Hoy", mine: "Mías y sin asignar", everyone: "De todos",
    groups: { fresh: "Nuevas, sin respuesta", overdue: "Atrasadas", today: "Hoy", later: "Más adelante", undated: "Sin fecha" }, clear: "Todo está hecho.",
    reply: "Escribir", call: "Llamar", open: "Abrir", moveTo: "Mover a", tomorrow: "Mañana", move: "Mover",
    next: "Siguiente paso", steps: { contact: "Contactar al cliente", measure: "Planificar la medición", design: "Hacer el diseño", offer: "Enviar la oferta", wait_client: "Esperar al cliente", other: "Otro" }, note: "Nota", due: "Fecha límite", saveStep: "Guardar paso",
    history: "Historial", fields: { status: "Estado", assignee_id: "Responsable", next_step: "Siguiente paso", next_note: "Nota", due_on: "Fecha", close_reason: "Motivo" }, none: "vacío", system: "Sistema",
    reason: "Motivo o comentario", ref: "Número", postcode: "Código postal", company: "Empresa", choices: "Pide", missing: "ya no está en el catálogo", from: "Enviado desde",
  },
  ru: {
    today: "Сегодня", mine: "Мои и свободные", everyone: "Все",
    groups: { fresh: "Новые, без ответа", overdue: "Просрочено", today: "Сегодня", later: "Позже", undated: "Без даты" }, clear: "Всё сделано.",
    reply: "Написать", call: "Позвонить", open: "Открыть", moveTo: "Перенести на", tomorrow: "Завтра", move: "Перенести",
    next: "Следующий шаг", steps: { contact: "Связаться с клиентом", measure: "Назначить замер", design: "Сделать проект", offer: "Отправить предложение", wait_client: "Ждём клиента", other: "Другое" }, note: "Заметка", due: "Срок", saveStep: "Сохранить шаг",
    history: "История", fields: { status: "Статус", assignee_id: "Ответственный", next_step: "Следующий шаг", next_note: "Заметка", due_on: "Дата", close_reason: "Причина" }, none: "пусто", system: "Система",
    reason: "Причина или комментарий", ref: "Номер", postcode: "Индекс", company: "Компания", choices: "Что нужно", missing: "уже нет в каталоге", from: "Отправлено со страницы",
  },
};
export const staffTexts = (lang: Locale) => T[lang];
