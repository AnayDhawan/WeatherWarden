import { levelGlyph } from "./glyphs";
import PixelGlyph from "./PixelGlyph";

export type AqiLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeatLevel = 1 | 2 | 3 | 4 | 5;

export const AQI_WORDS: Record<AqiLevel, string> = {
  1: "good",
  2: "moderate",
  3: "unhealthy for sensitive groups",
  4: "unhealthy",
  5: "very unhealthy",
  6: "hazardous",
};

export const HEAT_WORDS: Record<HeatLevel, string> = {
  1: "safe",
  2: "caution",
  3: "high",
  4: "danger",
  5: "extreme",
};

/** Which --ww-risk-N colour each level uses. Heat extreme shares the darkest red with AQI hazardous. */
export const AQI_RISK_TOKEN: Record<AqiLevel, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };
export const HEAT_RISK_TOKEN: Record<HeatLevel, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 6 };

/** Risk fills 5 and 6 are dark, so they take off-white text. The rest take charcoal. Checked for AA in the tests. */
export function riskInk(token: number): "dark" | "light" {
  return token >= 5 ? "light" : "dark";
}

export type RiskBadgeProps =
  | { kind: "aqi"; level: AqiLevel; value?: number; className?: string }
  | { kind: "heat"; level: HeatLevel; value?: number; className?: string };

/** AQI (6 levels) and heat (5 levels) badge: level-meter icon, word and the number when given. */
export default function RiskBadge(props: RiskBadgeProps) {
  const aqi = props.kind === "aqi";
  const word = aqi ? AQI_WORDS[props.level as AqiLevel] : HEAT_WORDS[props.level as HeatLevel];
  const token = aqi ? AQI_RISK_TOKEN[props.level as AqiLevel] : HEAT_RISK_TOKEN[props.level as HeatLevel];
  const max = aqi ? 6 : 5;
  return (
    <span
      className={`ww-risk${props.className ? ` ${props.className}` : ""}`}
      data-kind={props.kind}
      data-level={props.level}
      data-ink={riskInk(token)}
      style={{ background: `var(--ww-risk-${token})` }}
      data-testid="risk-badge"
    >
      <PixelGlyph rows={levelGlyph(props.level, max)} />
      <span className="ww-risk__word">
        <span className="ww-sr">{aqi ? "AQI " : "heat "}</span>
        {word}
      </span>
      {props.value !== undefined ? <span className="ww-risk__value">{props.value}</span> : null}
    </span>
  );
}
