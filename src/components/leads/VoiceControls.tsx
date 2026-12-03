"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Square, Volume2 } from "lucide-react";

type SpeechRecognitionAlternative = {
  transcript: string;
};

type SpeechRecognitionResult = {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
};

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function VoiceDictationButton({
  onFinalTranscript,
  onInterimChange,
  compact = false,
}: {
  onFinalTranscript: (text: string) => void;
  onInterimChange?: (interim: string) => void;
  compact?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<"en-IN" | "en-US" | "hi-IN">("en-IN");
  const [errorMsg, setErrorMsg] = useState("");
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const manualStopRef = useRef(false);
  const latestInterimRef = useRef("");

  const onFinalRef = useRef(onFinalTranscript);
  const onInterimRef = useRef(onInterimChange);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onInterimRef.current = onInterimChange;
  }, [onFinalTranscript, onInterimChange]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  function flushInterim() {
    const pending = latestInterimRef.current.trim();
    if (pending) {
      onFinalRef.current(pending);
      latestInterimRef.current = "";
    }
    onInterimRef.current?.("");
  }

  function stopListening() {
    manualStopRef.current = true;
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    recRef.current = null;
    flushInterim();
    setListening(false);
  }

  function createAndStartRecognition() {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setErrorMsg("Voice typing needs Chrome, Edge, or Safari.");
      return;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = lang;

    rec.onresult = (event) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalChunk += text;
        } else {
          interim += text;
        }
      }

      if (finalChunk.trim()) {
        latestInterimRef.current = "";
        onFinalRef.current(finalChunk.trim());
      }
      latestInterimRef.current = interim.trim();
      onInterimRef.current?.(latestInterimRef.current);
    };

    rec.onerror = (ev) => {
      const code = ev.error ?? "";
      if (code === "no-speech") {
        // Keep alive on silence; onend will restart if manualStopRef is false
        return;
      }
      if (code === "aborted" && manualStopRef.current) {
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed") {
        setErrorMsg("Microphone permission blocked. Allow mic in browser.");
      } else if (code === "audio-capture") {
        setErrorMsg("No microphone detected on this device.");
      } else if (code === "network") {
        setErrorMsg("Speech service offline/blocked in this browser.");
      } else {
        setErrorMsg(`Voice error (${code || "unknown"}). Try again.`);
      }
      manualStopRef.current = true;
      flushInterim();
      setListening(false);
    };

    rec.onend = () => {
      flushInterim();
      if (!manualStopRef.current) {
        // Auto-restart continuous listening after Chrome's pause timeout
        try {
          rec.start();
          return;
        } catch {
          // Fall through to stopped state
        }
      }
      setListening(false);
    };

    try {
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setErrorMsg("Unable to start voice recognition.");
      setListening(false);
    }
  }

  async function startListening() {
    setErrorMsg("");
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setErrorMsg("Voice typing needs Chrome, Edge, or Safari.");
      return;
    }

    // Request mic permission explicitly if mediaDevices is available
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) track.stop();
      } catch {
        setErrorMsg("Microphone permission denied or no mic found.");
        return;
      }
    }

    manualStopRef.current = false;
    latestInterimRef.current = "";
    createAndStartRecognition();
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {!compact && (
        <select
          aria-label="Dictation language"
          value={lang}
          disabled={listening}
          onChange={(e) =>
            setLang(e.target.value as "en-IN" | "en-US" | "hi-IN")
          }
          className="rounded border border-[#e5e7eb] bg-white px-1.5 py-0.5 text-[10.5px] text-zinc-600 disabled:opacity-50"
        >
          <option value="en-IN">EN (IN)</option>
          <option value="en-US">EN (US)</option>
          <option value="hi-IN">Hindi</option>
        </select>
      )}

      <button
        type="button"
        onClick={listening ? stopListening : startListening}
        title={listening ? "Stop voice typing" : "Speak to type into note"}
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
          listening
            ? "border-rose-300 bg-rose-50 text-rose-700"
            : "border-[#e5e7eb] bg-white text-zinc-700 hover:border-[#6d28d9] hover:text-[#6d28d9]"
        }`}
      >
        {listening ? (
          <>
            <span className="size-2 animate-pulse rounded-full bg-rose-500" />
            <MicOff className="size-3" />
            <span>Stop Speaking</span>
          </>
        ) : (
          <>
            <Mic className="size-3 text-[#6d28d9]" />
            <span>Speak Note</span>
          </>
        )}
      </button>

      {errorMsg && (
        <span className="text-[10.5px] text-rose-600">{errorMsg}</span>
      )}
    </div>
  );
}

export function ReadAloudButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function toggleSpeak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    // Chrome bug workaround: cancel() followed synchronously by speak() can drop the utterance.
    synth.cancel();
    setSpeaking(true);

    timerRef.current = setTimeout(() => {
      try {
        synth.resume();
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = synth.getVoices();
        const preferred =
          voices.find((v) => v.lang === "en-IN") ??
          voices.find((v) => v.lang.startsWith("en")) ??
          voices[0];
        if (preferred) utterance.voice = preferred;
        utterance.lang = preferred?.lang || "en-IN";
        utterance.rate = 1;
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
        synth.speak(utterance);
      } catch {
        setSpeaking(false);
      }
    }, 60);
  }

  return (
    <button
      type="button"
      onClick={toggleSpeak}
      title={speaking ? "Stop reading note" : "Listen to note"}
      className={`rounded p-1 transition-colors ${
        speaking
          ? "bg-[#ede9fe] text-[#6d28d9]"
          : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
      }`}
    >
      {speaking ? <Square className="size-3" /> : <Volume2 className="size-3" />}
    </button>
  );
}
