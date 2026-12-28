import "server-only";

import { RetryableModelError, type ToolRequest } from "@/lib/claude";

// Writes every summary except the weekly digest. Runs on Cloudflare's free
// allocation of 10,000 Neurons a day: https://developers.cloudflare.com/workers-ai/platform/pricing/
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
/** Low, so the summary stays close to the text. */
const TEMPERATURE = 0.2;
/** Cloudflare's code for "the free allocation of today is used up". */
const ALLOCATION_USED_UP = 3036;

type ChatCompletion = {
  choices?: { message?: { content?: unknown }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

/** The JSON object in an answer, which some models wrap in a Markdown code block. */
function parseObject(content: unknown) {
  try {
    const value: unknown =
      typeof content === "string" ? JSON.parse(content.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "")) : content;
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Like requestToolOutput in lib/claude.ts, but answered by an open model on Cloudflare Workers AI. */
export async function requestWorkersAiOutput(request: ToolRequest) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) throw new Error("Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN.");

  const schema = {
    type: "object",
    properties: request.properties,
    required: Object.keys(request.properties),
    additionalProperties: false,
  };
  const signal = AbortSignal.timeout(request.timeoutMs);

  let response: Response;
  let body: string;
  try {
    response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`, {
      method: "POST",
      signal,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_completion_tokens: request.maxTokens,
        // Thinking would count towards the tokens and the time of every request.
        chat_template_kwargs: { enable_thinking: false },
        temperature: TEMPERATURE,
        response_format: { type: "json_schema", json_schema: { name: request.toolName, schema } },
        messages: [
          { role: "system", content: request.system },
          {
            role: "user",
            // response_format only shapes the answer: the model has to read what each field should say.
            content: `${request.user}\n\nAnswer with one JSON object only. It has to follow this JSON Schema, including every description in it:\n${JSON.stringify(schema)}`,
          },
        ],
      }),
    });
    body = await response.text();
  } catch (error) {
    if (signal.aborted) throw new Error(`Workers AI did not answer within ${request.timeoutMs}ms.`);
    throw error;
  }

  if (!response.ok) {
    const message = `Workers AI returned ${response.status}: ${body.slice(0, 300)}`;
    const temporary = response.status === 408 || response.status === 429 || response.status >= 500;
    if (temporary && !body.includes(String(ALLOCATION_USED_UP))) throw new RetryableModelError(message);
    throw new Error(message);
  }

  const completion = parseObject(body) as ChatCompletion | null;
  const choice = completion?.choices?.[0];
  const { prompt_tokens: read, completion_tokens: written } = completion?.usage ?? {};
  console.log(`Workers AI ${request.toolName}: ${read} tokens in, ${written} out`);

  // How the answer ended, for the log: "length" means it was cut off.
  const ending = `finish_reason ${choice?.finish_reason}, ${written} of ${request.maxTokens} tokens`;
  const output = choice?.finish_reason === "length" ? null : parseObject(choice?.message?.content);
  if (!output) throw new RetryableModelError(`Workers AI did not finish ${request.toolName} (${ending}).`);
  return { output, model: MODEL, ending };
}
