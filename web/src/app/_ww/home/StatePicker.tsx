"use client";
// The state explorer: the seven honest states as radio options, and a card that shows a real recorded example of the chosen one.
// The options are native radio buttons in one group, so Tab, the arrow keys, Space and the screen reader announcement all come from the browser.
// Nothing moves on its own. The card is a polite live region, so a change of state is read out.
import { useId, useState } from "react";
import Stat from "../kit/Stat";
import StateBadge from "../kit/StateBadge";
import type { StateExample } from "./stateTypes";
import "./home.css";

export default function StatePicker({ examples }: { examples: StateExample[] }) {
  const group = useId();
  const [active, setActive] = useState(0);
  const cur = examples[active];

  return (
    <div className="ww-hpick" data-testid="state-picker">
      <fieldset className="ww-hpick__options">
        <legend className="ww-sr">honest state</legend>
        {examples.map((e, i) => (
          <label key={e.state} className="ww-hpick__opt" data-testid="state-option">
            <input type="radio" name={group} value={e.state} checked={i === active} onChange={() => setActive(i)} />
            <StateBadge state={e.state} />
          </label>
        ))}
      </fieldset>
      <div className="ww-hpick__result" aria-live="polite" aria-atomic="true" data-testid="state-result" data-state={cur.state.replaceAll(" ", "-")}>
        {cur.where ? <p className="ww-hpick__where">{cur.where}</p> : null}
        {cur.stat ? (
          <>
            <Stat label={cur.stat.label} value={cur.stat.value} unit={cur.stat.unit} state={cur.state} date={cur.stat.date} badge={cur.stat.badge} />
            {cur.stat.source ? <p className="ww-hpick__src">{cur.stat.source}</p> : null}
          </>
        ) : (
          <>
            <StateBadge state={cur.state} />
            <p className="ww-hpick__none">no example value right now</p>
          </>
        )}
        <p className="ww-hpick__meaning">{cur.meaning}</p>
        {cur.recorded ? <p className="ww-cardnote">{cur.recorded}</p> : null}
      </div>
    </div>
  );
}
