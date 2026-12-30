"use client";
// The city's local time now, HH:MM, kept current once a minute (the words "now" keep it from being read as the data time). Rendered after hydration only (a static page cannot know the time);
// the box keeps its width so nothing moves when the time appears.
import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

export default function LocalClock({ tz }: { tz: string }) {
  const minute = useSyncExternalStore(subscribe, minuteNow, () => null);
  const text =
    minute === null ? "" : new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(minute * 60_000));
  return (
    <span className="ww-clock" data-testid="local-time">
      local time now <time>{text}</time>
    </span>
  );
}
