import "server-only";

import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-sonnet-5";

export type ToolRequest = {
  toolName: string;
  toolDescription: string;
  /** JSON Schema of each field; nested objects need `additionalProperties: false`. */
  properties: Record<string, unknown>;
  system: string;
  user: string;
  maxTokens: number;
  /** Limit for the whole request, including the SDK's retries after temporary errors. */
  timeoutMs: number;
};

/** An unusable answer, which another attempt may fix. */
export class RetryableModelError extends Error {
  name = "RetryableModelError";
}

/** Asks Claude to answer through one tool call and returns its raw arguments, still to be validated. */
export async function requestToolOutput(request: ToolRequest) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Missing ANTHROPIC_API_KEY.");
  const signal = AbortSignal.timeout(request.timeoutMs);

  let message: Anthropic.Message;
  try {
    message = await new Anthropic().messages.create(
      {
        model: MODEL,
        max_tokens: request.maxTokens,
        // Forcing a tool call needs thinking off; it also keeps answers within the routes' 60s.
        thinking: { type: "disabled" },
        system: request.system,
        messages: [{ role: "user", content: `${request.user}\n\nCall ${request.toolName} with your answer.` }],
        tools: [
          {
            name: request.toolName,
            description: request.toolDescription,
            strict: true,
            input_schema: {
              type: "object",
              properties: request.properties,
              required: Object.keys(request.properties),
              additionalProperties: false,
            },
          },
        ],
        tool_choice: { type: "tool", name: request.toolName },
      },
      { signal },
    );
  } catch (error) {
    if (signal.aborted) throw new Error(`Claude did not answer within ${request.timeoutMs}ms.`);
    throw error;
  }

  console.log(`Claude ${request.toolName}: ${message.usage.input_tokens} tokens in, ${message.usage.output_tokens} out`);

  // How the answer ended, for the log: "max_tokens" means it was cut off.
  const ending = `stop_reason ${message.stop_reason}, ${message.usage.output_tokens} of ${request.maxTokens} tokens`;
  if (message.stop_reason === "refusal") throw new Error(`Claude declined the request (${ending}).`);

  const call = message.content.find((block) => block.type === "tool_use" && block.name === request.toolName);
  if (message.stop_reason !== "tool_use" || call?.type !== "tool_use") {
    throw new RetryableModelError(`Claude did not finish ${request.toolName} (${ending}).`);
  }
  return { output: call.input as Record<string, unknown>, model: message.model, ending };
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
    throw new RetryableModelError(`The model did not return "${name}" (received ${received}).`);
  }
  return items;
}
