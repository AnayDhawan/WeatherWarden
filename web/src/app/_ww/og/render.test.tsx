// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as cityCard from "@/app/[city]/opengraph-image";
import * as cityTwitter from "@/app/[city]/twitter-image";
import * as wardCard from "@/app/[city]/[ward]/opengraph-image";
import * as wardTwitter from "@/app/[city]/[ward]/twitter-image";
import { CARD_ALT, shareImage } from "./render";
import { CARD, titleSize } from "./ShareCard";

const png = async (res: Response) => {
  const bytes = new Uint8Array(await res.arrayBuffer());
  const view = new DataView(bytes.buffer);
  return { bytes, width: view.getUint32(16), height: view.getUint32(20), signature: Array.from(bytes.slice(0, 4)) };
};

describe("share card images", () => {
  it.each([["singapore"], ["stockholm"]])("%s renders a 1200 x 630 PNG", async (slug) => {
    const res = await shareImage(slug);
    expect(res.headers.get("content-type")).toBe("image/png");
    const img = await png(res);
    expect(img.signature).toEqual([137, 80, 78, 71]);
    expect([img.width, img.height]).toEqual([CARD.width, CARD.height]);
    expect(img.bytes.length).toBeLessThan(200_000);
  });

  it("a ward renders too, and an unknown city or ward is a 404", async () => {
    const img = await png(await shareImage("mumbai", "L"));
    expect([img.width, img.height]).toEqual([CARD.width, CARD.height]);
    await expect(shareImage("atlantis")).rejects.toThrow();
    await expect(shareImage("mumbai", "nope")).rejects.toThrow();
  });

  it("every route file exports the same static size, type, alt and one hour of revalidation", () => {
    for (const r of [cityCard, cityTwitter, wardCard, wardTwitter]) {
      expect(r.size).toEqual(CARD);
      expect(r.contentType).toBe("image/png");
      expect(r.alt).toBe(CARD_ALT);
      expect(r.revalidate).toBe(3600);
    }
  });

  it("long names get a smaller title", () => {
    expect(titleSize("Mumbai")).toBe(88);
    expect(titleSize("Manhattan Community")).toBe(68);
    expect(titleSize("Manhattan Community District 1")).toBe(52);
  });
});
