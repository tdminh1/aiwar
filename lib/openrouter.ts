import "server-only";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "anthropic/claude-sonnet-5";

type ToolRequest = {
  /** Shown in the OpenRouter activity log. */
  title: string;
  toolName: string;
  toolDescription: string;
  properties: Record<string, unknown>;
  system: string;
  user: string;
  maxTokens: number;
  timeoutMs: number;
};

/** A failure that another attempt may fix: an unusable answer, or a temporary error of the service. */
export class RetryableModelError extends Error {
  name = "RetryableModelError";
}

/** Asks the model to answer through one tool call and returns its raw arguments, still to be validated. */
export async function requestToolOutput(request: ToolRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY.");
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    signal: AbortSignal.timeout(request.timeoutMs),
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://www.aiwar.site",
      "X-Title": request.title,
    },
    body: JSON.stringify({
      model,
      max_tokens: request.maxTokens,
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.user },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: request.toolName,
            description: request.toolDescription,
            parameters: {
              type: "object",
              properties: request.properties,
              required: Object.keys(request.properties),
            },
          },
        },
      ],
      tool_choice: { type: "function", function: { name: request.toolName } },
    }),
  });

  const body = await response.text();
  let payload: {
    model?: string;
    choices?: Array<{ finish_reason?: string; error?: { message?: string }; message?: { tool_calls?: Array<{ function?: { name?: string; arguments?: string } }> } }>;
    usage?: { completion_tokens?: number };
    error?: { message?: string };
  };
  try {
    payload = JSON.parse(body);
  } catch {
    throw new RetryableModelError(`OpenRouter returned ${response.status} without valid JSON.`);
  }

  const choice = payload.choices?.[0];
  const serviceError = payload.error?.message || choice?.error?.message;
  if (!response.ok || serviceError) {
    const message = `OpenRouter returned ${response.status}: ${serviceError || "no message"}`;
    const temporary = response.ok || response.status === 429 || response.status >= 500;
    throw temporary ? new RetryableModelError(message) : new Error(message);
  }

  // How the answer ended, for the log: "length" means it was cut off.
  const ending = `finish_reason ${choice?.finish_reason ?? "unknown"}, ${payload.usage?.completion_tokens ?? "?"} of ${request.maxTokens} tokens`;
  const call = choice?.message?.tool_calls?.find((item) => item.function?.name === request.toolName);
  if (!call?.function?.arguments) throw new RetryableModelError(`OpenRouter did not call ${request.toolName} (${ending}).`);
  let output: Record<string, unknown>;
  try {
    output = JSON.parse(call.function.arguments);
  } catch {
    throw new RetryableModelError(`OpenRouter sent invalid arguments for ${request.toolName} (${ending}).`);
  }
  return { output, model: payload.model || model, ending };
}

// Tool-call markup the model sometimes leaks into a value, e.g. <parameter name="results">.
const PARAMETER_TAG = /<\/?parameter\b[^>]*>/gi;

function parseList(raw: string): unknown {
  const text = raw.replace(PARAMETER_TAG, "").trim();
  try {
    return JSON.parse(text);
  } catch {
    return text.split(/\n|<\/?[a-z_]+>/i).map((line) => line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, ""));
  }
}

/**
 * Reads a list field from tool output. The model sometimes sends the list as
 * one string (JSON, tagged items, or lines), bare or as the only array item.
 * Throws when nothing usable is left, so an incomplete answer is never saved.
 */
export function readTextList(output: Record<string, unknown>, name: string) {
  let value = output[name];
  if (Array.isArray(value) && value.length === 1 && typeof value[0] === "string" && /^\s*[[<]/.test(value[0])) {
    value = value[0];
  }
  if (typeof value === "string") value = parseList(value);

  const items = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : [];
  if (!items.length) {
    const received = JSON.stringify(output[name])?.slice(0, 200) ?? "nothing";
    throw new RetryableModelError(`OpenRouter did not return "${name}" (received ${received}).`);
  }
  return items;
}
