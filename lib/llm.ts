export const LLM_PROVIDERS = [
  { id: "openai", label: "OpenAI", defaultModel: "gpt-4o-mini" },
  { id: "anthropic", label: "Anthropic / Claude", defaultModel: "claude-sonnet-4-5" },
  { id: "gemini", label: "Google Gemini", defaultModel: "gemini-2.0-flash" },
  { id: "xai", label: "xAI Grok", defaultModel: "grok-2-latest" },
  { id: "meta", label: "Meta (via OpenAI-compatible endpoint)", defaultModel: "llama-3.3-70b-instruct" },
  { id: "openrouter", label: "OpenRouter", defaultModel: "openai/gpt-4o-mini" },
  { id: "custom", label: "Custom OpenAI-compatible", defaultModel: "" },
] as const;

export type DesignInput = {
  prompt: string;
  gender: string;
  category: string;
  region: string;
  season: string;
};

export type DesignBrief = {
  title: string;
  fabric: string;
  colours: string;
  sizes: string;
  brief: string;
  source: "llm" | "template";
};

// --- Template fallback (never presented as an LLM result) -------------------
const HOT = ["lagos", "nigeria", "ghana", "kenya", "india", "thailand", "vietnam", "philippines", "miami", "houston", "texas", "florida", "los angeles", "phoenix", "dubai", "uae", "brazil", "mexico", "indonesia", "malaysia", "singapore", "australia"];
const COLD = ["new york", "chicago", "london", "uk", "canada", "toronto", "germany", "france", "korea", "seoul", "japan", "denver", "seattle", "portland", "sweden", "norway"];

export function templateBrief(input: DesignInput): DesignBrief {
  const regionLower = input.region.toLowerCase();
  const seasonLower = input.season.toLowerCase();
  const isHot = HOT.some((h) => regionLower.includes(h)) || ["summer", "spring"].includes(seasonLower);
  const isCold = COLD.some((c) => regionLower.includes(c)) || ["winter", "autumn", "fall"].includes(seasonLower);

  let fabric: string;
  if (input.category === "outerwear") fabric = isCold ? "Heavyweight wool blend / water-resistant shell with quilted lining" : "Lightweight water-resistant nylon shell with mesh lining";
  else if (input.category === "active") fabric = "Moisture-wicking recycled polyester-spandex (4-way stretch, ~220 GSM)";
  else if (input.category === "formal") fabric = isHot ? "Tropical wool / linen blend (breathable, half-lined)" : "Merino wool blend with a slight stretch";
  else if (isHot) fabric = "Breathable cotton-linen blend (lightweight, ~180 GSM) — wicks heat, holds colour in strong sun";
  else if (isCold) fabric = "Brushed cotton fleece / heavyweight jersey (~320 GSM) for warmth and layering";
  else fabric = "Midweight cotton twill / jersey (~240 GSM) — versatile for mixed weather";

  const colours = isHot
    ? "Sun-washed palette: coral, sand, sky blue, lime, white — colours that read fresh in bright light"
    : isCold
      ? "Deep palette: charcoal, navy, burgundy, forest, black — colours that hold up in grey light and layer well"
      : "Balanced palette: black, white, olive, denim blue, plus one statement colour (orange or pink)";

  const sizes = input.gender === "kids" ? "Kids 4, 6, 8, 10, 12, 14" : "XS, S, M, L, XL, 2XL (add 3XL+ if your audience asks)";

  const brief = [
    `Design concept: ${input.prompt}`,
    ``,
    `Made for: ${input.gender || "unisex"} · ${input.category} · selling in ${input.region || "your region"} · ${input.season || "year-round"} season.`,
    ``,
    `Fabric call: ${fabric}. Region matters — ${isHot ? "hot/humid markets punish heavy, non-breathable fabric; light natural blends sell and wear better." : isCold ? "colder markets need weight and layering room; size the cut slightly relaxed for base layers." : "a midweight fabric keeps the piece sellable across most of the season."}`,
    ``,
    `Colours: ${colours}.`,
    `Sizes to offer: ${sizes}.`,
    ``,
    `Next steps: save a mockup image, add this design to your store, set your price, and add your Stripe keys so you can get paid when it sells.`,
    ``,
    `(Generated from the Cool AF template — connect your own LLM in Settings for AI-written briefs.)`,
  ].join("\n");

  return {
    title: input.prompt.slice(0, 60) || "Untitled design",
    fabric,
    colours,
    sizes,
    brief,
    source: "template",
  };
}

// --- LLM call (best effort, provider-specific) -------------------------------
async function fetchWithTimeout(url: string, init: RequestInit, ms = 25000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

const SYSTEM = `You are a fashion design assistant for independent clothing sellers. Reply with ONLY a JSON object: {"title": string, "fabric": string, "colours": string, "sizes": string, "brief": string}. The brief (150-250 words) must cover the design concept, why the fabric suits the selling region and season, colour reasoning, and sizing notes for the gender/category.`;

function parseBrief(text: string, input: DesignInput): DesignBrief | null {
  try {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const j = JSON.parse(match[0]);
    if (!j.brief) return null;
    const fallback = templateBrief(input);
    return {
      title: String(j.title || input.prompt.slice(0, 60)),
      fabric: String(j.fabric || fallback.fabric),
      colours: String(j.colours || fallback.colours),
      sizes: String(j.sizes || fallback.sizes),
      brief: String(j.brief),
      source: "llm",
    };
  } catch {
    return null;
  }
}

async function openAiCompatible(url: string, apiKey: string, model: string, input: DesignInput): Promise<string> {
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Design prompt: ${input.prompt}\nGender: ${input.gender}\nCategory: ${input.category}\nSelling region: ${input.region}\nSeason: ${input.season}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

export async function generateBrief(
  profile: { provider: string; model: string; base_url?: string | null; apiKey: string } | null,
  input: DesignInput,
): Promise<DesignBrief> {
  if (!profile?.apiKey) return templateBrief(input);
  try {
    let text = "";
    const userMsg = `Design prompt: ${input.prompt}\nGender: ${input.gender}\nCategory: ${input.category}\nSelling region: ${input.region}\nSeason: ${input.season}`;
    if (profile.provider === "anthropic") {
      const res = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": profile.apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: profile.model, max_tokens: 1200, system: SYSTEM, messages: [{ role: "user", content: userMsg }] }),
      });
      if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
      const data = await res.json();
      text = (data?.content ?? []).map((c: { text?: string }) => c.text ?? "").join("\n");
    } else if (profile.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(profile.model)}:generateContent?key=${encodeURIComponent(profile.apiKey)}`;
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: `${SYSTEM}\n\n${userMsg}` }] }] }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("\n");
    } else {
      const base =
        profile.base_url ||
        (profile.provider === "openai"
          ? "https://api.openai.com/v1"
          : profile.provider === "openrouter"
            ? "https://openrouter.ai/api/v1"
            : profile.provider === "xai"
              ? "https://api.x.ai/v1"
              : "");
      if (!base) return templateBrief(input); // e.g. Meta/custom without a base URL
      text = await openAiCompatible(`${base.replace(/\/$/, "")}/chat/completions`, profile.apiKey, profile.model, input);
    }
    return parseBrief(text, input) ?? { ...templateBrief(input), brief: text.slice(0, 4000), source: "llm" };
  } catch {
    // Never fake an LLM result — fall back and label it template.
    return templateBrief(input);
  }
}
