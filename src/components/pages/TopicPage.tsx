import type { Locale } from "@/i18n/dict";
import { Arrow } from "@/components/Arrow";
import { CHOICES, PAGES, pageUi } from "@/lib/pages";
import type { Topic } from "@/lib/topics";
import { getDict } from "@/i18n/dict";
import { IkeaBuilder } from "./IkeaBuilder";
import { TopicForm } from "./TopicForm";

/** What we offer on the left, the request form beside it. Used by IKEA, services and business. */
export function TopicPage({ topic, lang }: { topic: Topic; lang: Locale }) {
  const p = PAGES[topic];
  return (
    <div className="wrap py-10 sm:py-14 lg:py-20">
      <h1 className="display enter max-w-4xl text-balance text-[clamp(36px,3.4vw+14px,68px)]">{p.title[lang]}</h1>
      <p className="lead enter enter-2 mt-4 max-w-2xl text-pretty sm:mt-5">{p.lead[lang]}</p>
      <a href="#request" className="btn-primary btn-lg btn-arrow mt-7 lg:!hidden">{p.formTitle[lang]} <span className="ar" aria-hidden><Arrow /></span></a>
      {topic === "ikea" && <IkeaBuilder lang={lang} t={{ cfg: getDict(lang).cfg, catalog: getDict(lang).catalog }} />}
      <div className="mt-12 grid grid-cols-1 gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-8">
        <section className="lg:col-span-5" aria-labelledby="t-list">
          <h2 id="t-list" className="text-xl font-semibold">{p.listTitle[lang]}</h2>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {CHOICES[topic].filter((c) => c.text).map((c) => (
              <li key={c.id} className="py-5">
                <h3 className="text-lg font-medium">{c.label[lang]}</h3>
                <p className="mt-1.5 max-w-[58ch] text-pretty text-[15px] text-muted">{c.text![lang]}</p>
              </li>
            ))}
          </ul>
          {topic === "ikea" && <p className="mt-5 text-sm text-muted">{pageUi(lang).ikeaNote}</p>}
        </section>
        <div id="request" className="scroll-mt-28 lg:col-span-6 lg:col-start-7"><TopicForm topic={topic} lang={lang} /></div>
      </div>
    </div>
  );
}
