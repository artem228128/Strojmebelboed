// Translates the supplier's Ukrainian catalogue text (product names, spec values) by dictionary:
// known phrases and words are replaced, codes, sizes and Latin brand names are left alone, and an
// unknown word (mostly a decor's name: "Арізона", "Шелдон") is transliterated.
// The dictionary is catalog/i18n-src/words.tsv, compiled into catalog/i18n.json by
// scripts/build-catalog-i18n.mjs. Kept free of Node and Next imports so a script can run it too.

export type Lang = "ru" | "en" | "nl" | "es";
export const LANG_COL: Record<Lang, number> = { ru: 0, en: 1, nl: 2, es: 3 };

/** Ukrainian (lower case) → [ru, en, nl, es]. Keys with a space, dot or slash are phrases. */
export type WordDict = Record<string, [string, string, string, string]>;

const CYR = "А-Яа-яІіЇїЄєҐґЁёЪъЫыЭэ";
const WORD = `[${CYR}][${CYR}'’ʼ-]*[${CYR}]|[${CYR}]`;
const NOT_CYR_BEFORE = `(?<![${CYR}'’ʼ])`;
const NOT_CYR_AFTER = `(?![${CYR}'’ʼ])`;

const LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i",
  ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "yu", я: "ya", ё: "e", ъ: "",
  ы: "y", э: "e", "'": "", "’": "", "ʼ": "",
};
// Capital letters that look like Latin ones: in codes such as "Р2О" or "Н = 100".
const LOOKALIKE: Record<string, string> = {
  А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", У: "Y", І: "I",
};
const RU: Record<string, string> = { і: "и", ї: "йи", є: "е", ґ: "г", "'": "", "’": "", "ʼ": "" };

const isUpper = (s: string) => s === s.toUpperCase() && s !== s.toLowerCase();

function transliterate(word: string, lang: Lang): string {
  if (lang === "ru") {
    return [...word].map((ch) => {
      const low = ch.toLowerCase();
      const r = RU[low];
      if (r === undefined) return ch;
      return ch !== low ? r.toUpperCase() : r;
    }).join("");
  }
  if (word.length <= 3 && isUpper(word) && [...word].every((c) => LOOKALIKE[c])) {
    return [...word].map((c) => LOOKALIKE[c]).join("");
  }
  let out = "";
  for (const ch of word) {
    const low = ch.toLowerCase();
    const r = LAT[low] ?? ch;
    out += ch !== low ? r.charAt(0).toUpperCase() + r.slice(1) : r;
  }
  // Decor names are mostly foreign words spelt in Cyrillic: "Конкордія" → "Konkordia", "Стокгольм" → "Stokgolm".
  out = out.replace(/iya\b/g, "ia").replace(/iy(?=[aeiou])/g, "i").replace(/ks/g, "x").replace(/([aeiou])i\b/g, "$1y");
  return isUpper(word) && word.length > 1 ? out.toUpperCase() : out;
}

function matchCase(src: string, out: string): string {
  if (!out) return out;
  if (src.length > 4 && isUpper(src) && out === out.toLowerCase()) return out.toUpperCase();
  const first = src.charAt(0);
  if (isUpper(first)) return out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export interface Translator {
  (text: string): string;
}

// Ukrainian (and Russian) inflection endings, longest first: "металевими" is found through
// "металевий". The cases matter little once the word is English, Dutch or Spanish.
const ENDINGS = ["ими", "ого", "ому", "ими", "ами", "ями", "ові", "еві", "ий", "ій", "ої", "ою", "ею", "ах", "ях", "ам", "ям", "ів", "їв", "ей", "ом", "ем", "им", "их", "ої", "ые", "ая", "ое", "ый", "а", "я", "у", "ю", "і", "и", "е", "о", "ь", "й", "ї"];
export function stem(word: string): string {
  const w = word.toLowerCase();
  for (const e of ENDINGS) if (w.length - e.length >= 4 && w.endsWith(e)) return w.slice(0, -e.length);
  return w;
}

const MATERIALS = "дуб|горіх|ясен|ясень|бук|клен|вишня|сосна|в'яз|в’яз|мармур|граніт|бетон|камінь|акація|береза|каштан|гікорі|пінія|модрина|тік|венге|евкаліпт|вільха|яблуня|травертин|онікс|сланець|кедр|груша|слива|палісандр|оріх";
const DECOR = new RegExp(`${NOT_CYR_BEFORE}(${MATERIALS})\\s+([${CYR}][${CYR}'’ʼ-]*[${CYR}])${NOT_CYR_AFTER}`, "giu");

/** Builds a translator for one language. `onMiss` hears every word it had to transliterate. */
export function makeTranslator(dict: WordDict, lang: Lang, onMiss?: (word: string) => void): Translator {
  const col = LANG_COL[lang];
  // An empty cell means "no phrase for this language": the words are translated one by one.
  const phrases = Object.keys(dict)
    .filter((k) => dict[k][col] !== "" && !new RegExp(`^(?:${WORD})$`, "u").test(k))
    .sort((a, b) => b.length - a.length);
  // Phrases first (longest first), then any single word.
  const parts = [...phrases.map((p) => NOT_CYR_BEFORE + escape(p).replace(/ /g, "\\s*") + (/[A-Za-zА-яІіЇїЄєҐґ]$/u.test(p) ? NOT_CYR_AFTER : "")), NOT_CYR_BEFORE + `(?:${WORD})`];
  const re = new RegExp(parts.join("|"), "giu");
  const memo = new Map<string, string>();
  const norm = (k: string) => k.toLowerCase().replace(/\s+/g, "");
  const lookup = new Map(Object.entries(dict).filter(([, v]) => v[col] !== "").map(([k, v]) => [norm(k), v[col]]));
  const byStem = new Map<string, string>();
  for (const [k, v] of Object.entries(dict)) {
    if (!/[\s./]/.test(k) && v[col] !== "=" && v[col] !== "") {
      const st = stem(k);
      if (st.length >= 4 && !byStem.has(st)) byStem.set(st, v[col]);
    }
  }

  return (text: string) => {
    if (!/[А-Яа-яІіЇїЄєҐґ]/.test(text)) return text;
    const hit = memo.get(text);
    if (hit !== undefined) return hit;
    let s = text;
    if (lang !== "ru") {
      s = s.replace(/([А-Яа-яІіЇїЄєҐґ])-(?=[A-Za-z])/g, "$1 "); // "МДФ-Deep Black" → "MDF Deep Black"
      // Sizes: "4200х600х40" with a Cyrillic "х", and "Д340хШ405хВ65" (length, width, height).
      s = s.replace(/(\d)\s*[хХ]\s*(?=[\dДШВ])/g, "$1x");
      s = s.replace(/(\d)-(?:х|ти|ми|ох)(?![А-Яа-яІіЇїЄєҐґ])/g, "$1"); // "2-х дверей" → "2 doors"
      const lwh = lang === "nl" ? { Д: "L", Ш: "B", В: "H" } : lang === "es" ? { Д: "L", Ш: "An", В: "Al" } : { Д: "L", Ш: "W", В: "H" };
      s = s.replace(/(^|[\s(x])([ДШВ])(?=\d)/g, (_, a: string, l: "Д" | "Ш" | "В") => a + lwh[l]);
    }
    // A decor: a material and its name, "Дуб Сельма" → "Selma oak" (en, nl), "roble Selma" (es). Only
    // when the name is not a word the dictionary knows (then it is a colour or a quality: "дуб темний").
    if (lang !== "ru") {
      s = s.replace(DECOR, (whole, mat: string, name: string) => {
        const known = lookup.has(norm(name)) || byStem.has(stem(name));
        const m = lookup.get(norm(mat)) ?? byStem.get(stem(mat));
        if (known || !m) return whole;
        const n = transliterate(name, lang);
        const nm = n.charAt(0).toUpperCase() + n.slice(1);
        return lang === "es" ? `${matchCase(mat, m)} ${nm}` : `${nm} ${m.toLowerCase()}`;
      });
    }
    s = s.replace(re, (m) => {
      const out = lookup.get(norm(m));
      if (out !== undefined) return out === "=" ? transliterate(m, lang) : matchCase(m, out);
      const near = byStem.get(stem(m));
      if (near !== undefined) return matchCase(m, near);
      onMiss?.(m);
      return transliterate(m, lang);
    });
    s = s.replace(/ {2,}/g, " ").replace(/\s+,/g, ",").replace(/,\s*,/g, ",").trim();
    if (lang === "en") s = s.replace(/(\d),(\d)/g, "$1.$2"); // 0,8 mm → 0.8 mm
    // "(уп.16шт.)" → "(pack 16 pcs)"
    s = s.replace(/\b(pack|pak|paq\.)(?=\d)/g, "$1 ").replace(/(\d)(pcs|st\.|uds\.)/g, "$1 $2");
    // Lower-case the start of a phrase that follows a comma it brought along ("…, moisture-resistant").
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (memo.size < 50_000) memo.set(text, s);
    return s;
  };
}
