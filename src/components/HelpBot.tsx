"use client";

import { useEffect, useRef, useState } from "react";
import { BotMessageSquare, Send, Sparkles, UserRound, X } from "lucide-react";
import {
  MAX_ANSWER_LENGTH,
  MAX_QUESTION_LENGTH,
  findFaqAnswer,
  type HelpListResponse,
  type HelpQuestion,
} from "@/lib/help";

type Tab = "bot" | "mine" | "inbox";
type ChatMessage =
  | { id: number; from: "user"; text: string }
  | { id: number; from: "bot"; text: string; askSenior?: string };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const POLL_MS = 30_000;
const GREETING: ChatMessage = {
  id: 0,
  from: "bot",
  text: "Hi! I’m the PropDesk helper. Ask me anything about your CRM — like “how many new leads today?” or “show 2 BHK properties for rent”. If I can’t help, you can ask the team.",
};

async function readError(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? `Something went wrong (error ${response.status}). Please try again.`;
}

async function fetchHelp(): Promise<{ data: HelpListResponse } | { error: string }> {
  try {
    const response = await fetch("/api/help", { cache: "no-store" });
    if (!response.ok) return { error: await readError(response) };
    return { data: (await response.json()) as HelpListResponse };
  } catch {
    return { error: "Could not load questions. Check your connection." };
  }
}

/** **bold** inside a line, rendered as React elements (never as raw HTML). */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4
      ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
      : part,
  );
}

/** Shows the AI's light Markdown (bold, bullet and numbered lists, headings) as clean text. */
function FormattedText({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={i}>{inline(item)}</li>);
    blocks.push(list.ordered
      ? <ol key={blocks.length} className="list-decimal space-y-0.5 pl-5">{items}</ol>
      : <ul key={blocks.length} className="list-disc space-y-0.5 pl-5">{items}</ul>);
    list = null;
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flush();
    if (!line) continue;
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    blocks.push(heading
      ? <p key={blocks.length} className="font-semibold">{inline(heading[1])}</p>
      : <p key={blocks.length}>{inline(line)}</p>);
  }
  flush();
  return <div className="space-y-1.5">{blocks}</div>;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** Floating assistant button in the bottom-right: help bot, plus questions answered by any staff member. */
export function HelpBot() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("bot");
  const [data, setData] = useState<HelpListResponse | null>(null);
  const [loadError, setLoadError] = useState("");

  // Check once on start (for the unread dot), then refresh every 30s only while the panel is open.
  useEffect(() => {
    let cancelled = false;
    const refresh = () => fetchHelp().then((result) => {
      if (cancelled) return;
      if ("error" in result) {
        setLoadError(result.error);
      } else {
        setData(result.data);
        setLoadError("");
      }
    });
    void refresh();
    const timer = open ? setInterval(() => void refresh(), POLL_MS) : undefined;
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [open]);

  const unread = data?.mine.some((q) => q.unread) ?? false;
  // Questions waiting on me: open to everyone, or @sent to me.
  const openCount = data?.inbox.filter((q) => !q.answer && (!q.assignedTo || q.assignedTo === data.me)).length ?? 0;

  async function showMine() {
    setTab("mine");
    if (!unread) return;
    const response = await fetch("/api/help", { method: "PUT" });
    if (response.ok) setData((d) => d && { ...d, mine: d.mine.map((q) => ({ ...q, unread: false })) });
  }

  return (
    <>
      {/* Kept mounted while closed so the bot conversation survives closing and tab switches. */}
        <section
          aria-label="Help"
          hidden={!open}
          className="fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100vh-8rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_48px_-16px_rgba(15,23,42,0.25)] sm:right-6"
        >
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="relative grid size-9 place-items-center rounded-full bg-slate-950 text-white"><Sparkles className="size-[17px]" aria-hidden /><span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-slate-400" aria-hidden /></span>
              <div>
                <p className="text-[14px] font-semibold text-slate-900">PropDesk Assistant</p>
                <p className="text-[11.5px] text-slate-500">Help and team answers</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close help" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <X className="size-4" />
            </button>
          </header>

          <div role="tablist" className="flex border-b border-slate-200 bg-white text-[12.5px] font-medium">
            <TabButton active={tab === "bot"} onClick={() => setTab("bot")}>Ask the bot</TabButton>
            <TabButton active={tab === "mine"} onClick={() => void showMine()} dot={unread}>My questions</TabButton>
            <TabButton active={tab === "inbox"} onClick={() => setTab("inbox")} count={openCount}>Answer</TabButton>
          </div>

          <div className={tab === "bot" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
            <BotChat
              active={open && tab === "bot"}
              team={data?.team ?? []}
              onAsked={(q) => setData((d) => d && { ...d, mine: [q, ...d.mine] })}
            />
          </div>
          {tab === "mine" && <QuestionList items={data?.mine ?? []} error={loadError} empty="You haven’t asked the team anything yet." />}
          {tab === "inbox" && data && (
            <AnswerInbox
              items={data.inbox}
              me={data.me}
              error={loadError}
              onAnswered={(q) => setData((d) => d && {
                ...d,
                inbox: d.inbox.map((x) => (x.id === q.id ? q : x)),
                mine: d.mine.map((x) => (x.id === q.id ? q : x)),
              })}
            />
          )}
        </section>


      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close help" : "Open help"}
        aria-expanded={open}
        className="fixed bottom-5 right-4 z-50 grid size-14 place-items-center rounded-full bg-slate-950 text-white shadow-[0_12px_24px_-8px_rgba(15,23,42,0.6)] transition-transform hover:scale-105 hover:bg-slate-800 sm:right-6"
      >
        {open ? <X className="size-6" /> : <BotMessageSquare className="size-6" />}
        {!open && (unread || openCount > 0) && (
          <span className="absolute right-0.5 top-0.5 size-3.5 rounded-full border-2 border-slate-950 bg-white" aria-label="New activity" />
        )}
      </button>
    </>
  );
}

function TabButton({ active, onClick, children, dot, count }: {
  active: boolean; onClick: () => void; children: React.ReactNode; dot?: boolean; count?: number;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`relative flex-1 px-2 py-2.5 transition-colors ${active ? "border-b-2 border-slate-900 text-slate-900" : "border-b-2 border-transparent text-slate-500 hover:text-slate-900"}`}
    >
      {children}
      {dot && <span className="ml-1 inline-block size-2 rounded-full bg-slate-950" aria-label="new answer" />}
      {!!count && <span className="ml-1 rounded-full bg-slate-900 px-1.5 text-[10.5px] text-white">{count}</span>}
    </button>
  );
}

/** The @teammate in a message (longest name wins, so "@Raj Kumar" beats "@Raj"), and the rest of the text. */
function parseMention(text: string, team: string[]) {
  const lowerText = text.toLowerCase();
  const name = [...team].sort((a, b) => b.length - a.length).find((n) => lowerText.includes(`@${n.toLowerCase()}`));
  if (!name) return null;
  const at = lowerText.indexOf(`@${name.toLowerCase()}`);
  const rest = (text.slice(0, at) + text.slice(at + name.length + 1)).replace(/\s+/g, " ").trim();
  return { name, rest };
}

function BotChat({ active, team, onAsked }: { active: boolean; team: string[]; onAsked: (q: HelpQuestion) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [pickerClosed, setPickerClosed] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Put the cursor in the chat box whenever the bot tab is shown.
  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  // "@ra" at the end of the text opens the teammate picker.
  const mentionQuery = /(?:^|\s)@([^@]*)$/.exec(text)?.[1] ?? null;
  const suggestions = mentionQuery === null || pickerClosed
    ? []
    : team.filter((n) => n.toLowerCase().includes(mentionQuery.toLowerCase()) && n.toLowerCase() !== mentionQuery.trim().toLowerCase()).slice(0, 6);

  function pick(name: string) {
    setText((t) => t.replace(/@([^@]*)$/, `@${name} `));
    setHighlight(0);
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!suggestions.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((h) => (h + step + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      pick(suggestions[Math.min(highlight, suggestions.length - 1)]);
    } else if (event.key === "Escape") {
      setPickerClosed(true);
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, thinking]);

  function push(...items: DistributiveOmit<ChatMessage, "id">[]) {
    setMessages((m) => [...m, ...items.map((item) => ({ ...item, id: nextId.current++ }) as ChatMessage)]);
  }

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const question = text.trim();
    if (!question || thinking || sending) return;
    const mention = parseMention(question, team);
    if (mention) {
      if (!mention.rest) {
        push({ from: "bot", text: `Type your question after @${mention.name}.` });
        return;
      }
      setText("");
      push({ from: "user", text: question });
      await sendQuestion(mention.rest, mention.name);
      return;
    }
    setText("");
    push({ from: "user", text: question });
    setThinking(true);
    // Earlier turns give the AI context for follow-ups like "and yesterday?".
    const history = [...messages.filter((m) => m.id !== GREETING.id), { from: "user" as const, text: question }]
      .map((m) => ({ role: m.from === "user" ? "user" : "assistant", text: m.text }));
    try {
      const response = await fetch("/api/help/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (response.status === 501) {
        // AI not configured: fall back to the built-in guide.
        const answer = findFaqAnswer(question);
        push({ from: "bot", text: answer ?? "I don’t know that one yet. Want me to ask the team?", askSenior: question });
        return;
      }
      if (!response.ok) throw new Error(await readError(response));
      const { reply } = (await response.json()) as { reply: string };
      push({ from: "bot", text: reply, askSenior: question });
    } catch (error) {
      push({ from: "bot", text: error instanceof Error ? error.message : "Something went wrong.", askSenior: question });
    } finally {
      setThinking(false);
    }
  }

  async function sendQuestion(question: string, assignedTo?: string) {
    setSending(true);
    try {
      const response = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, assignedTo }),
      });
      if (!response.ok) throw new Error(await readError(response));
      onAsked((await response.json()) as HelpQuestion);
      push({
        from: "bot",
        text: assignedTo
          ? `Sent to ${assignedTo}. You’ll see their answer under “My questions”.`
          : "Sent! Someone from the team will reply soon. You’ll see the answer under “My questions”.",
      });
    } catch (error) {
      push({ from: "bot", text: error instanceof Error ? error.message : "Could not send your question." });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-2 ${m.from === "user" ? "justify-end" : ""}`}>
            {m.from === "bot" && <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-slate-950 text-white"><Sparkles className="size-3" aria-hidden /></span>}
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${m.from === "user" ? "bg-slate-900 text-white" : "border border-slate-200 bg-slate-50 text-slate-800"}`}>
              {m.from === "bot" ? <FormattedText text={m.text} /> : <p className="whitespace-pre-wrap">{m.text}</p>}
              {m.from === "bot" && m.askSenior && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuestion(m.askSenior!)}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <UserRound className="size-3.5" aria-hidden /> Ask the team
                </button>
              )}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="flex gap-2" role="status">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-slate-950 text-white"><Sparkles className="size-3" aria-hidden /></span>
            <p className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-500">Checking the CRM…</p>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form onSubmit={ask} className="relative flex gap-2 border-t border-slate-200 bg-white p-3">
        {suggestions.length > 0 && (
          <ul id="help-mentions" role="listbox" aria-label="Teammates" className="absolute bottom-full left-3 right-3 mb-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {suggestions.map((name, i) => (
              <li key={name} role="option" aria-selected={i === highlight}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(name)}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] ${i === highlight ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <span className="grid size-6 place-items-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-700">{name.charAt(0).toUpperCase()}</span>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        )}
        <label htmlFor="help-question" className="sr-only">Your question</label>
        <input
          id="help-question"
          ref={inputRef}
          autoComplete="off"
          value={text}
          onChange={(e) => { setText(e.target.value); setPickerClosed(false); setHighlight(0); }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={suggestions.length > 0}
          aria-controls="help-mentions"
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Ask anything, or type @ to ask a teammate…"
          className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-3 focus:ring-slate-900/5"
        />
        <button type="submit" disabled={!text.trim() || thinking || sending} aria-label="Send" className="grid size-10 place-items-center rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40">
          <Send className="size-4" />
        </button>
      </form>
    </>
  );
}

function QuestionList({ items, error, empty }: { items: HelpQuestion[]; error: string; empty: string }) {
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4">
      {error && <p role="alert" className="rounded-lg border border-slate-300 bg-slate-50 p-2 text-[12.5px] font-medium text-slate-900">{error}</p>}
      {!error && items.length === 0 && <p className="pt-8 text-center text-[13px] text-slate-500">{empty}</p>}
      {items.map((q) => (
        <article key={q.id} className="rounded-xl border border-slate-200 bg-white p-3 text-[13px]">
          <p className="font-semibold text-slate-900">{q.question}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">{q.assignedTo ? `To ${q.assignedTo} · ` : "To the team · "}{formatTime(q.createdAt)}</p>
          {q.answer ? (
            <div className="mt-2 rounded-lg bg-slate-50 p-2 border border-slate-100">
              <p className="whitespace-pre-wrap text-slate-900">{q.answer}</p>
              <p className="mt-1 text-[11px] text-slate-500">— {q.answeredBy}{q.answeredAt && `, ${formatTime(q.answeredAt)}`}</p>
            </div>
          ) : (
            <p className="mt-2 text-[12px] font-medium italic text-slate-500">Waiting for an answer…</p>
          )}
        </article>
      ))}
    </div>
  );
}

function AnswerInbox({ items, me, error, onAnswered }: { items: HelpQuestion[]; me: string; error: string; onAnswered: (q: HelpQuestion) => void }) {
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4">
      {error && <p role="alert" className="rounded-lg border border-slate-300 bg-slate-50 p-2 text-[12.5px] font-medium text-slate-900">{error}</p>}
      {!error && items.length === 0 && <p className="pt-8 text-center text-[13px] text-slate-500">No questions from the team yet.</p>}
      {items.map((q) => <AnswerCard key={q.id} question={q} me={me} onAnswered={onAnswered} />)}
    </div>
  );
}

function AnswerCard({ question, me, onAnswered }: { question: HelpQuestion; me: string; onAnswered: (q: HelpQuestion) => void }) {
  const [draft, setDraft] = useState(question.answer ?? "");
  const [editing, setEditing] = useState(!question.answer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/help/${question.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: draft }),
      });
      if (!response.ok) throw new Error(await readError(response));
      onAnswered((await response.json()) as HelpQuestion);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the answer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{question.askedBy} · {formatTime(question.createdAt)}</p>
        {question.assignedTo === me && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10.5px] font-medium text-white">For you</span>}
        {question.assignedTo && question.assignedTo !== me && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-600">To {question.assignedTo}</span>}
      </div>
      <p className="mt-1 font-semibold text-slate-900">{question.question}</p>
      {editing ? (
        <form onSubmit={save} className="mt-2 space-y-2">
          <label htmlFor={`answer-${question.id}`} className="sr-only">Your answer</label>
          <textarea
            id={`answer-${question.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_ANSWER_LENGTH}
            rows={3}
            placeholder="Write your answer…"
            className="w-full rounded-lg border border-slate-200 p-2 text-[13px] outline-none focus:border-slate-400 focus:ring-3 focus:ring-slate-900/5"
          />
          {error && <p role="alert" className="text-[12px] font-medium text-slate-900">{error}</p>}
          <button type="submit" disabled={saving || !draft.trim()} className="h-8 rounded-lg bg-slate-900 px-3 text-[12px] font-medium text-white hover:bg-slate-800 disabled:opacity-40">
            {saving ? "Sending…" : "Send answer"}
          </button>
        </form>
      ) : (
        <div className="mt-2 rounded-lg bg-slate-50 p-2 border border-slate-100">
          <p className="whitespace-pre-wrap">{question.answer}</p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>— {question.answeredBy}</span>
            <button type="button" onClick={() => setEditing(true)} className="font-medium text-slate-700 hover:underline">Edit</button>
          </div>
        </div>
      )}
    </article>
  );
}
