"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Shows today's date in the visitor's browser (nothing during prerender, so no mismatch). */
export function TodayDate() {
  const today = useSyncExternalStore(
    subscribe,
    () =>
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    () => "",
  );
  return <span suppressHydrationWarning>{today || " "}</span>;
}
