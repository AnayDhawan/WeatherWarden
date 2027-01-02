import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Pwa from "./Pwa";

let online = true;
beforeEach(() => {
  online = true;
  vi.spyOn(window.navigator, "onLine", "get").mockImplementation(() => online);
  document.body.innerHTML = "";
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const go = (state: "online" | "offline") => {
  online = state === "online";
  act(() => {
    window.dispatchEvent(new Event(state));
  });
};

describe("offline banner", () => {
  it("shows nothing while there is a connection", () => {
    render(<Pwa />);
    expect(screen.queryByTestId("offline-banner")).toBeNull();
  });

  it("appears when the connection drops, with the age of the newest data, and goes when it returns", () => {
    const at = new Date(Date.now() - 3 * 3_600_000).toISOString();
    document.body.insertAdjacentHTML("beforeend", `<p class="ww-stat__date"><time datetime="${at}">x</time></p>`);
    render(<Pwa />);
    go("offline");
    const banner = screen.getByTestId("offline-banner");
    expect(banner).toHaveAttribute("role", "status");
    expect(banner).toHaveTextContent(/You are offline\..*Its newest data is 3 h old, data date \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC\./);
    go("online");
    expect(screen.queryByTestId("offline-banner")).toBeNull();
  });

  it("starts with the banner when the page loads offline", () => {
    online = false;
    render(<Pwa />);
    expect(screen.getByTestId("offline-banner")).toHaveTextContent("Each number keeps its own data date.");
  });
});
