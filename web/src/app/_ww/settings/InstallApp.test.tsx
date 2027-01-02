import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InstallApp from "./InstallApp";

let standalone = false;
beforeEach(() => {
  standalone = false;
  delete window.__wwInstall;
  window.matchMedia = ((q: string) => ({ matches: standalone && q.includes("standalone"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const offer = () => {
  const e = new Event("beforeinstallprompt") as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
  e.prompt = vi.fn(() => Promise.resolve());
  e.userChoice = Promise.resolve({ outcome: "accepted" });
  return e;
};

describe("install panel", () => {
  it("without an offer, points at the browser menu and has no button", () => {
    render(<InstallApp />);
    expect(screen.getByTestId("install-app")).toHaveAttribute("data-mode", "menu");
    expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();
  });

  it("uses an offer the layout caught before the page was idle", () => {
    window.__wwInstall = offer() as never;
    render(<InstallApp />);
    expect(screen.getByRole("button", { name: "Install app" })).toBeInTheDocument();
  });

  it("shows the button when the offer arrives later, and asks the browser when pressed", async () => {
    render(<InstallApp />);
    const e = offer();
    act(() => {
      window.dispatchEvent(e);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Install app" }));
    });
    expect(e.prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();
  });

  it("says so when it already runs as an app", () => {
    standalone = true;
    render(<InstallApp />);
    expect(screen.getByTestId("install-app")).toHaveTextContent("WeatherWarden is installed on this device.");
  });
});
