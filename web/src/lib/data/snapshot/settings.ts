import type { BuildAqOptions } from "../fusion/aq";

/** AQ settings a request may carry: one source instead of the blend, an opt-in local index. */
export type BuildAqOptionsLite = Pick<BuildAqOptions, "source" | "local">;
