import { getDict, type Locale } from "@/i18n/dict";
import { CHOICES, PAGES, pageUi } from "@/lib/pages";
import { ikeaTexts } from "@/lib/ikea/texts";
import type { Topic } from "@/lib/topics";
import { RequestForm } from "./RequestForm";

/** The request form of a page, with its texts in one language. */
export function TopicForm({ topic, lang, initial }: { topic: Topic; lang: Locale; initial?: string }) {
  const t = getDict(lang);
  const p = PAGES[topic];
  return (
    <RequestForm
      topic={topic} title={p.formTitle[lang]} choose={p.choose[lang]} messagePh={p.messagePh[lang]} initial={initial} ui={pageUi(lang)} studio={t.studio}
      choices={CHOICES[topic].map((c) => ({ id: c.id, label: c.label[lang] }))}
      ikea={topic === "ikea" ? ikeaTexts(lang).ui : undefined}
      labels={{ name: t.cfg.name, email: t.cfg.email, error: t.ai.error }}
    />
  );
}
