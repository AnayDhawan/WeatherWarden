/**
 * The night theme colours the share card uses. An image cannot read CSS variables, so the values are copied here and
 * palette.test.ts fails when one drifts from web/tokens.css. Temperature ramp and risk scale are the same tokens the site uses.
 */
export const PALETTE = {
  bg: "#111827",
  fg: "#FAFAFA",
  surface: "#1A212F",
  border: "#323844",
  dim: "#9CA3AF",
  temp: ["#60A5FA", "#22D3EE", "#A3E635", "#FBBF24", "#FB923C", "#FB7185"],
  risk: ["#22C55E", "#EAB308", "#F97316", "#EF4444", "#9333EA", "#7F1D1D"],
} as const;

/** Token name for each palette entry, for the drift test. */
export const PALETTE_TOKENS: Array<[string, string]> = [
  ["--ww-bg", PALETTE.bg],
  ["--ww-fg", PALETTE.fg],
  ["--ww-surface", PALETTE.surface],
  ["--ww-border", PALETTE.border],
  ["--ww-dim", PALETTE.dim],
  ...PALETTE.temp.map((v, i): [string, string] => [`--ww-temp-${i + 1}`, v]),
  ...PALETTE.risk.map((v, i): [string, string] => [`--ww-risk-${i + 1}`, v]),
];
