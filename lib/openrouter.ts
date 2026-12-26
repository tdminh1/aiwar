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

  const payload = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { tool_calls?: Array<{ function?: { name?: string; arguments?: string } }> } }>;
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(payload.error?.message || `OpenRouter returned ${response.status}`);

  const call = payload.choices?.[0]?.message?.tool_calls?.find((item) => item.function?.name === request.toolName);
  const output = JSON.parse(call?.function?.arguments || "{}") as Record<string, unknown>;
  return { output, model: payload.model || model };
}
