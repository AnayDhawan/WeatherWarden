"use client";
// The one moving picture in "honest by default": the seven honest states in a column, with a frame that steps down them.
// Every state is real text at full strength (the fade at the ends is a mask), so nothing depends on the motion.
// The frame stops for reduced motion and while the pointer is on the wheel.
import { useEffect, useState, type CSSProperties } from "react";
import StateBadge from "../kit/StateBadge";
import { HONEST_STATES } from "../kit/states";
import "./home.css";

export default function StateWheel() {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % HONEST_STATES.length), 1600);
    return () => window.clearInterval(t);
  }, [held]);

  return (
    <div
      className="ww-wheel"
      data-testid="state-wheel"
      style={{ "--active": active, "--rows": HONEST_STATES.length } as CSSProperties}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <div className="ww-wheel__frame" aria-hidden="true" />
      <ul className="ww-wheel__list">
        {HONEST_STATES.map((s) => (
          <li key={s} className="ww-wheel__row">
            <StateBadge state={s} />
          </li>
        ))}
      </ul>
    </div>
  );
}
