/**
 * Complex Policy Reasoning & Approval Wording via Groq (GPT-OSS 120B).
 * Auto-selected for multi-factor TADA policy analysis, flag evaluation, and reviewer note drafting.
 */

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GPT_OSS_120B_MODEL = "openai/gpt-oss-120b";

export async function runGroqPolicyReasoning({
  systemPrompt,
  userPrompt,
  maxTokens = 500,
}: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GPT_OSS_120B_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim().length > 0 ? content.trim() : null;
  } catch {
    return null;
  }
}

export async function draftPolicyRejectionNote({
  note,
  reasonLabel,
  action,
}: {
  note: string;
  reasonLabel: string;
  action: string;
}): Promise<{ suggestion: string; modelUsed: string }> {
  const aiDraft = await runGroqPolicyReasoning({
    systemPrompt:
      "You are an enterprise Travel & Daily Allowance (TADA) compliance assistant. Rewrite the reviewer's short note into a polite, clear, policy-aligned message without inventing any new dates, amounts, or facts.",
    userPrompt: `Action: ${action}\nReason Category: ${reasonLabel}\nReviewer Draft Note: ${note}\n\nProvide a concise 2-3 sentence professional message.`,
    maxTokens: 220,
  });

  if (aiDraft) {
    return { suggestion: aiDraft, modelUsed: "GPT-OSS 120B (Groq)" };
  }

  const cleaned = note.replace(/\s+/g, " ").replace(/\.+$/, "");
  const formattedNote = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  const fallback =
    action === "REJECTED"
      ? `Thank you for your submission. This claim could not be approved under "${reasonLabel}". Note: ${formattedNote}. Please reach out if you have supporting clarification.`
      : `Thank you for your submission. This claim is being returned regarding "${reasonLabel}". Note: ${formattedNote}. Kindly update the details and resubmit for review.`;

  return { suggestion: fallback, modelUsed: "local-template" };
}
