import { MAX_QUESTION_LENGTH } from "@/lib/help";
import { TOOL_DECLARATIONS, istDate, runTool } from "@/server/assistant-tools";
import { authorize, jsonError } from "@/server/properties";

/** Alias that follows Google's current free Flash model; set GEMINI_MODEL to pin a specific one. */
const MODEL = process.env.GEMINI_MODEL ?? "gemini-flash-latest";
const MAX_HISTORY = 12;
const MAX_TOOL_ROUNDS = 5;
const TIMEOUT_MS = 25_000;

type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; [key: string]: unknown };
type Content = { role: "user" | "model"; parts: Part[] };
type GeminiResponse = { candidates?: { content?: Content }[]; error?: { message?: string } };

function systemPrompt(userName: string, isManager: boolean) {
  const now = new Date();
  return `You are PropDesk Assistant, the helper inside Reflex Realty's real-estate CRM.
Today is ${istDate(now)} (${now.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" })}), India time.
You are talking to ${userName}${isManager ? ", who can see every lead" : ", a sales staff member who can only see their own leads"}.
- Answer questions about the CRM's data (leads, properties, requirements, contacts) ONLY by calling the tools. Never guess numbers.
- Work out dates yourself: "today" = ${istDate(now)}, "this week" starts on Monday, "this month" starts on the 1st.
- Be short and clear. Use plain numbers and small bullet lists. Prices are Indian rupees; write lakh/crore.
- You cannot see phone numbers or email addresses; say so if asked, and point to the lead or contact page.
- For "how do I" questions about using the CRM, answer from general knowledge of the app's pages: Leads (Kanban, table, Add Leads), Contacts, Properties, Requirements, Site Visits, Tasks, Reports.
- If you can't answer, say so and suggest the "Ask the team" button.
- You can only read data. If asked to change something, explain how to do it in the app.`;
}

async function callGemini(apiKey: string, system: string, contents: Content[], signal: AbortSignal) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
      generationConfig: { temperature: 0.2 },
    }),
    signal,
  });
  const data = (await response.json().catch(() => ({}))) as GeminiResponse;
  return { status: response.status, data };
}

/** Body: { messages: { role: "user" | "assistant", text: string }[] }. Returns { reply }. */
export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return jsonError("The AI assistant is not set up yet.", 501);

  const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
  if (!Array.isArray(body?.messages)) return jsonError("Invalid request", 400);
  const contents: Content[] = [];
  for (const m of body.messages.slice(-MAX_HISTORY)) {
    const text = typeof m?.text === "string" ? m.text.trim().slice(0, MAX_QUESTION_LENGTH) : "";
    if (!text) continue;
    contents.push({ role: m.role === "assistant" ? "model" : "user", parts: [{ text }] });
  }
  if (contents.at(-1)?.role !== "user") return jsonError("Ask a question first.", 400);

  const system = systemPrompt(access.userName, access.isManager);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      let { status, data } = await callGemini(apiKey, system, contents, controller.signal);
      if (status === 503) {
        // Free models are often briefly overloaded: wait a moment and try once more.
        await new Promise((resolve) => setTimeout(resolve, 1500));
        ({ status, data } = await callGemini(apiKey, system, contents, controller.signal));
      }
      if (status === 503) return jsonError("The free AI is busy right now. Please try again in a minute.", 503);
      if (status === 429) return jsonError("The free AI limit was reached. Please wait a minute and try again.", 429);
      if (status >= 400) {
        console.error("Gemini request failed:", status, data.error?.message ?? "");
        return jsonError("The AI assistant is unavailable right now.", 502);
      }
      const content = data.candidates?.[0]?.content;
      if (!content?.parts?.length) return Response.json({ reply: "Sorry, I couldn't come up with an answer. Try asking another way." });
      const calls = content.parts.filter((p) => p.functionCall);
      if (!calls.length) {
        const reply = content.parts.map((p) => p.text ?? "").join("").trim();
        return Response.json({ reply: reply || "Sorry, I couldn't come up with an answer." }, { headers: { "Cache-Control": "private, no-store" } });
      }
      // Keep the model's turn unchanged (Gemini needs its signatures back), then add the tool results.
      contents.push({ role: "model", parts: content.parts });
      const results = await Promise.all(calls.map(async ({ functionCall }) => ({
        functionResponse: {
          name: functionCall!.name,
          response: { result: await runTool(access, functionCall!.name, functionCall!.args ?? {}) },
        },
      })));
      contents.push({ role: "user", parts: results });
    }
    return Response.json({ reply: "That question needed too many lookups. Try asking something more specific." });
  } catch (error) {
    if (controller.signal.aborted) return jsonError("The AI took too long to answer. Please try again.", 504);
    console.error("Assistant failed:", error instanceof Error ? error.message : "unknown error");
    return jsonError("The AI assistant is unavailable right now.", 502);
  } finally {
    clearTimeout(timer);
  }
}
