"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Send, Smile, UserRound, X } from "lucide-react";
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
  text: "Hi! I’m the PropDesk helper. Ask me how to do something in the CRM. If I can’t help, I’ll post your question for the team to answer.",
};

async function readError(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? "Something went wrong. Please try again.";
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

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** Floating smiley in the bottom-right: help bot, plus questions answered by any staff member. */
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
  const openCount = data?.inbox.filter((q) => !q.answer).length ?? 0;

  async function showMine() {
    setTab("mine");
    if (!unread) return;
    const response = await fetch("/api/help", { method: "PUT" });
    if (response.ok) setData((d) => d && { ...d, mine: d.mine.map((q) => ({ ...q, unread: false })) });
  }

  return (
    <>
      {open && (
        <section
          aria-label="Help"
          className="fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100vh-8rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#e7e5f4] bg-white shadow-[0_24px_48px_-16px_rgba(28,26,51,0.35)] sm:right-6"
        >
          <header className="flex items-center justify-between bg-red-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Smile className="size-5" aria-hidden />
              <p className="text-[14px] font-bold">Need help?</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close help" className="rounded-md p-1 hover:bg-white/15">
              <X className="size-4" />
            </button>
          </header>

          <div role="tablist" className="flex border-b border-[#efedfc] text-[12.5px] font-semibold">
            <TabButton active={tab === "bot"} onClick={() => setTab("bot")}>Ask the bot</TabButton>
            <TabButton active={tab === "mine"} onClick={() => void showMine()} dot={unread}>My questions</TabButton>
            <TabButton active={tab === "inbox"} onClick={() => setTab("inbox")} count={openCount}>Answer</TabButton>
          </div>

          {tab === "bot" && <BotChat onAsked={(q) => setData((d) => d && { ...d, mine: [q, ...d.mine] })} />}
          {tab === "mine" && <QuestionList items={data?.mine ?? []} error={loadError} empty="You haven’t asked the team anything yet." />}
          {tab === "inbox" && data && (
            <AnswerInbox
              items={data.inbox}
              error={loadError}
              onAnswered={(q) => setData((d) => d && {
                ...d,
                inbox: d.inbox.map((x) => (x.id === q.id ? q : x)),
                mine: d.mine.map((x) => (x.id === q.id ? q : x)),
              })}
            />
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close help" : "Open help"}
        aria-expanded={open}
        className="fixed bottom-5 right-4 z-50 grid size-14 place-items-center rounded-full bg-red-600 text-white shadow-[0_12px_24px_-8px_rgba(220,38,38,0.7)] transition-transform hover:scale-105 hover:bg-red-700 sm:right-6"
      >
        {open ? <X className="size-6" /> : <Smile className="size-7" />}
        {!open && (unread || openCount > 0) && (
          <span className="absolute right-0.5 top-0.5 size-3.5 rounded-full border-2 border-white bg-amber-400" aria-label="New activity" />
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
      className={`relative flex-1 px-2 py-2.5 transition-colors ${active ? "border-b-2 border-red-600 text-red-600" : "text-[#77758c] hover:text-[#1c1a33]"}`}
    >
      {children}
      {dot && <span className="ml-1 inline-block size-2 rounded-full bg-amber-400" aria-label="new answer" />}
      {!!count && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-[10.5px] text-white">{count}</span>}
    </button>
  );
}

function BotChat({ onAsked }: { onAsked: (q: HelpQuestion) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function push(...items: DistributiveOmit<ChatMessage, "id">[]) {
    setMessages((m) => [...m, ...items.map((item) => ({ ...item, id: nextId.current++ }) as ChatMessage)]);
  }

  function ask(event: React.FormEvent) {
    event.preventDefault();
    const question = text.trim();
    if (!question) return;
    setText("");
    const answer = findFaqAnswer(question);
    push(
      { from: "user", text: question },
      answer
        ? { from: "bot", text: answer, askSenior: question }
        : { from: "bot", text: "I don’t know that one yet. Want me to ask the team?", askSenior: question },
    );
  }

  async function sendToSenior(question: string) {
    setSending(true);
    try {
      const response = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) throw new Error(await readError(response));
      onAsked((await response.json()) as HelpQuestion);
      push({ from: "bot", text: "Sent! Someone from the team will reply soon. You’ll see the answer under “My questions”." });
    } catch (error) {
      push({ from: "bot", text: error instanceof Error ? error.message : "Could not send your question." });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf9fe] p-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-2 ${m.from === "user" ? "justify-end" : ""}`}>
            {m.from === "bot" && <Bot className="mt-1 size-5 shrink-0 text-red-600" aria-hidden />}
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${m.from === "user" ? "bg-red-600 text-white" : "bg-white text-[#1c1a33] shadow-xs"}`}>
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.from === "bot" && m.askSenior && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendToSenior(m.askSenior!)}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[12px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <UserRound className="size-3.5" aria-hidden /> Ask the team
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={ask} className="flex gap-2 border-t border-[#efedfc] p-3">
        <label htmlFor="help-question" className="sr-only">Your question</label>
        <input
          id="help-question"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Type your question…"
          className="h-10 flex-1 rounded-xl border border-[#e7e5f4] px-3 text-[13px] outline-none focus:border-red-400"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Send" className="grid size-10 place-items-center rounded-xl bg-red-600 text-white hover:bg-red-700 disabled:opacity-40">
          <Send className="size-4" />
        </button>
      </form>
    </>
  );
}

function QuestionList({ items, error, empty }: { items: HelpQuestion[]; error: string; empty: string }) {
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf9fe] p-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-[12.5px] text-red-700">{error}</p>}
      {!error && items.length === 0 && <p className="pt-8 text-center text-[13px] text-[#77758c]">{empty}</p>}
      {items.map((q) => (
        <article key={q.id} className="rounded-xl bg-white p-3 text-[13px] shadow-xs">
          <p className="font-semibold text-[#1c1a33]">{q.question}</p>
          <p className="mt-0.5 text-[11px] text-[#9a98ad]">{formatTime(q.createdAt)}</p>
          {q.answer ? (
            <div className="mt-2 rounded-lg bg-[#efedfc] p-2">
              <p className="whitespace-pre-wrap text-[#1c1a33]">{q.answer}</p>
              <p className="mt-1 text-[11px] text-[#77758c]">— {q.answeredBy}{q.answeredAt && `, ${formatTime(q.answeredAt)}`}</p>
            </div>
          ) : (
            <p className="mt-2 text-[12px] font-medium text-amber-600">Waiting for an answer…</p>
          )}
        </article>
      ))}
    </div>
  );
}

function AnswerInbox({ items, error, onAnswered }: { items: HelpQuestion[]; error: string; onAnswered: (q: HelpQuestion) => void }) {
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf9fe] p-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-[12.5px] text-red-700">{error}</p>}
      {!error && items.length === 0 && <p className="pt-8 text-center text-[13px] text-[#77758c]">No questions from the team yet.</p>}
      {items.map((q) => <AnswerCard key={q.id} question={q} onAnswered={onAnswered} />)}
    </div>
  );
}

function AnswerCard({ question, onAnswered }: { question: HelpQuestion; onAnswered: (q: HelpQuestion) => void }) {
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
    <article className="rounded-xl bg-white p-3 text-[13px] shadow-xs">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9a98ad]">{question.askedBy} · {formatTime(question.createdAt)}</p>
      <p className="mt-1 font-semibold text-[#1c1a33]">{question.question}</p>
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
            className="w-full rounded-lg border border-[#e7e5f4] p-2 text-[13px] outline-none focus:border-red-400"
          />
          {error && <p role="alert" className="text-[12px] text-red-700">{error}</p>}
          <button type="submit" disabled={saving || !draft.trim()} className="h-8 rounded-lg bg-red-600 px-3 text-[12px] font-semibold text-white hover:bg-red-700 disabled:opacity-40">
            {saving ? "Sending…" : "Send answer"}
          </button>
        </form>
      ) : (
        <div className="mt-2 rounded-lg bg-[#efedfc] p-2">
          <p className="whitespace-pre-wrap">{question.answer}</p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#77758c]">
            <span>— {question.answeredBy}</span>
            <button type="button" onClick={() => setEditing(true)} className="font-semibold text-red-600 hover:underline">Edit</button>
          </div>
        </div>
      )}
    </article>
  );
}
