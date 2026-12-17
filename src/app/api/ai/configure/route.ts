import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { DESIGN_SCHEMA, FALLBACK, MODEL, PRODUCT_RULES, client, langName, quickParse } from "@/lib/ai";
import { normalizeConfig, summary, validate } from "@/lib/configurator/engine";
import type { Config } from "@/lib/configurator/types";

export const maxDuration = 120;

const Body = z.object({
  text: z.string().max(4000).default(""),
  image: z
    .object({
      data: z.string().max(7_000_000), // base64, ≤ ~5 MB
      mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
    })
    .optional(),
  locale: z.string().default("nl"),
  current: z.unknown().optional(),
});

const SYSTEM = `You are the design assistant inside the Strojmebelboed online furniture configurator.
Turn the client's description and/or photo (room photo, wall, sketch or floor plan) into a configuration that can actually be produced.

${PRODUCT_RULES}

Guidelines:
- If a photo or plan is given, estimate the available wall/niche size from visible references (door ≈ 2100 mm high, ceiling ≈ 2600 mm, floor tiles, sockets), and fit the furniture to it, leaving ~10 mm clearance in niches. Prefer measurements stated by the client over estimates.
- Choose section count so each section is 450–900 mm wide.
- Match decors to the client's taste or to the room's style in the photo.
- Respect every production limit above; if the wish is impossible, design the nearest feasible option and say so.
- Write "explanation" in the client's language given below, warmly and concisely, mentioning key assumptions (e.g. estimated sizes) and suggesting to verify measurements.`;

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { text, image, locale } = parsed.data;
  const current = parsed.data.current ? normalizeConfig(parsed.data.current as Partial<Config>) : undefined;
  if (!text.trim() && !image) return Response.json({ error: "empty" }, { status: 400 });

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } });
  content.push({
    type: "text",
    text: `Client language: ${langName(locale)}.
Current configuration (modify it if the request is a change, replace it if the request is a new piece): ${current ? summary(current) : "none"}.
Client request: ${text.trim() || "(no text — design from the image)"}`,
  });

  try {
    const res = await client().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      system: SYSTEM,
      output_config: { effort: "medium", format: { type: "json_schema", schema: DESIGN_SCHEMA as unknown as Record<string, unknown> } },
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") return Response.json({ error: "refusal" }, { status: 422 });
    const block = res.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") throw new Error("no text block");
    const out = JSON.parse(block.text) as { config: Partial<Config>; explanation: string };
    const config = normalizeConfig(out.config);
    return Response.json({ config, explanation: out.explanation, issues: validate(config), source: "ai" });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || (e instanceof Anthropic.AnthropicError && !(e instanceof Anthropic.APIError))) {
      // AI not configured: fall back to the built-in parser for text requests.
      if (image && !text.trim()) return Response.json({ error: "offline" }, { status: 503 });
      const { config } = quickParse(text, current);
      return Response.json({ config, explanation: "", issues: validate(config), source: "offline" });
    }
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "busy" }, { status: 429 });
    console.error("[ai/configure]", e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
