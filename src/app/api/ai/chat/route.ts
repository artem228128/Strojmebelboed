import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { FALLBACK, MODEL, PRODUCT_RULES, client, langName } from "@/lib/ai";
import { normalizeConfig, summary, validate } from "@/lib/configurator/engine";
import { quote } from "@/lib/configurator/pricing.server";
import { DEMO_SET } from "@/lib/configurator/materials";
import { currentRules } from "@/lib/pricing/store.server";
import type { Config } from "@/lib/configurator/types";

export const maxDuration = 120;

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).min(1).max(40),
  locale: z.string().default("nl"),
  current: z.unknown().optional(),
});

const SYSTEM = `You are the furniture consultant on the Strojmebelboed website (bespoke furniture for the Netherlands and EU).
Answer questions about materials, decors, hardware, interior layout, care, the buying process (personal designer, designer collections, online configurator), lead times and installation.
Be warm, concise and practical; you sell comfort, individuality and saved time — not just furniture.
Facts: production 4–6 weeks after approval; delivery and installation by Strojmebelboed in NL, EU on request; prices include VAT 21% for NL; 5-year warranty on carcass and hardware; free first consultation.
Never invent exact prices — the configurator calculates them. When a change to the design is wanted, tell the client what to change in the configurator or suggest the "Describe" tab. For complex rooms suggest a personal designer.

${PRODUCT_RULES}`;

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { messages, locale } = parsed.data;
  const current = parsed.data.current ? normalizeConfig(parsed.data.current as Partial<Config>) : null;
  const context = current
    ? `Client's current configurator design: ${summary(current)}. Price incl. VAT: €${quote(current, DEMO_SET, await currentRules()).total}. Technical issues: ${validate(current).map((i) => i.code).join(", ") || "none"}.`
    : "No design yet.";

  try {
    const stream = client().beta.messages.stream({
      model: MODEL,
      max_tokens: 4000,
      ...FALLBACK,
      output_config: { effort: "low" },
      system: [
        { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
        { type: "text", text: `Reply in ${langName(locale)}. ${context}` },
      ],
      messages,
    });
    // Wait for the first event so auth/config errors surface as a proper HTTP error.
    const iter = stream[Symbol.asyncIterator]();
    const first = await iter.next();
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      async start(controller) {
        const push = (ev: Anthropic.Beta.BetaRawMessageStreamEvent) => {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") controller.enqueue(encoder.encode(ev.delta.text));
        };
        try {
          if (!first.done) push(first.value);
          for (let r = await iter.next(); !r.done; r = await iter.next()) push(r.value);
        } catch (e) {
          console.error("[ai/chat stream]", e);
        }
        controller.close();
      },
    });
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || (e instanceof Anthropic.AnthropicError && !(e instanceof Anthropic.APIError)))
      return Response.json({ error: "offline" }, { status: 503 });
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "busy" }, { status: 429 });
    console.error("[ai/chat]", e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
