/**
 * Fonts for the share card. Satori reads TTF, not WOFF2, so the card has its own copies of the brand fonts (the same files as
 * brand/fonts, both OFL). `new URL(..., import.meta.url)` makes Next trace and ship them with the route.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const read = (url: URL) => readFile(fileURLToPath(url));

export async function cardFonts() {
  const [regular, bold, jersey] = await Promise.all([
    read(new URL("./assets/JetBrainsMono-Regular.ttf", import.meta.url)),
    read(new URL("./assets/JetBrainsMono-Bold.ttf", import.meta.url)),
    read(new URL("./assets/Jersey10-Regular.ttf", import.meta.url)),
  ]);
  return [
    { name: "JetBrains Mono", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "JetBrains Mono", data: bold, weight: 700 as const, style: "normal" as const },
    { name: "Jersey 10", data: jersey, weight: 400 as const, style: "normal" as const },
  ];
}

/** The wordmark as an image source (the brand's one-path pixel wordmark, light on dark). */
export async function wordmarkSrc(): Promise<string> {
  const svg = await read(new URL("./assets/wordmark-on-dark.svg", import.meta.url));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}
