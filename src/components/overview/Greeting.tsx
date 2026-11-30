"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Returns a plain string so React can compare snapshots with ===.
function readClock(): string {
  const now = new Date();
  const hour = now.getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return `${part}|${date}`;
}

/** Time-of-day greeting and today's date, worked out in the visitor's browser. */
export function Greeting({ name }: { name: string }) {
  const clock = useSyncExternalStore(subscribe, readClock, () => "");
  const [part, date] = clock ? clock.split("|") : [null, null];

  return (
    <div>
      <p className="text-[12px] text-zinc-400">{date ?? " "}</p>
      <h1 className="mt-1 text-[30px] leading-tight tracking-[-0.035em] text-zinc-900 sm:text-[36px]">
        {part ? `Good ${part}` : "Welcome back"}, {name}
      </h1>
    </div>
  );
}
