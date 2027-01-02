// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { newestDataDate, offlineMessage } from "./dataAge";

const html = (body: string) => {
  const d = document.implementation.createHTMLDocument("t");
  d.body.innerHTML = body;
  return d;
};

describe("newest data date on a page", () => {
  it("takes the newest of the stat dates and the date line", () => {
    const d = html(`
      <p class="ww-dateline"><time datetime="2027-01-02T10:00:00Z">a</time></p>
      <p class="ww-stat__date"><time datetime="2027-01-02T12:30:00Z">b</time></p>
      <p class="ww-stat__date"><time datetime="2027-01-02T11:00:00Z">c</time></p>
      <time datetime="2027-01-02T23:00:00Z">a clock, not a data date</time>`);
    expect(newestDataDate(d)).toBe("2027-01-02T12:30:00Z");
  });

  it("is null when the page prints no data date", () => {
    expect(newestDataDate(html("<p>about</p>"))).toBeNull();
    expect(newestDataDate(html('<p class="ww-stat__date"><time datetime="junk">x</time></p>'))).toBeNull();
  });
});

describe("offline message", () => {
  const now = Date.parse("2027-01-02T15:30:00Z");

  it("says how old the newest data is and its data date", () => {
    expect(offlineMessage("2027-01-02T12:30:00Z", now)).toBe(
      "You are offline. This page shows what it had when it loaded. Its newest data is 3 h old, data date 2027-01-02 12:30 UTC.",
    );
  });

  it("without a date, says each number keeps its own", () => {
    expect(offlineMessage(null, now)).toBe("You are offline. This page shows what it had when it loaded. Each number keeps its own data date.");
  });

  it("has no dashes", () => {
    expect(offlineMessage("2027-01-02T12:30:00Z", now) + offlineMessage(null, now)).not.toMatch(/[\u2013\u2014]/);
  });
});
