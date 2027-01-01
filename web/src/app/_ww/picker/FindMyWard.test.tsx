import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LocateAnswer, LocateFailureKind } from "@/lib/findWard";
import FindMyWard from "./FindMyWard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// The lookup is mocked: no test here reaches a real geolocation or the network.
const findMyWard = vi.fn<() => Promise<LocateAnswer>>();
vi.mock("@/lib/findWard", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/findWard")>()), findMyWard: () => findMyWard() }));

const CITIES = [
  { slug: "mumbai", name: "Mumbai" },
  { slug: "berlin", name: "Berlin" },
];

beforeEach(() => {
  push.mockClear();
  findMyWard.mockReset();
});
afterEach(cleanup);

const press = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /find my ward/i }));
  });
};
const status = () => screen.getByTestId("find-ward-status").textContent ?? "";

describe("FindMyWard", () => {
  it("asks for nothing until the button is pressed, and says what it does with the position", () => {
    render(<FindMyWard cities={CITIES} />);
    expect(findMyWard).not.toHaveBeenCalled();
    expect(status()).toContain("Uses your position once");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });

  it("opens the ward page when the position is in a ward", async () => {
    findMyWard.mockResolvedValue({ level: "ward", city: "mumbai", ward: { id: "F-S", name: "F South" } });
    render(<FindMyWard cities={CITIES} />);
    await press();
    expect(findMyWard).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/mumbai/F-S");
    expect(status()).toBe("Opening F South, Mumbai.");
  });

  it("opens the city page when the city has no ward registry", async () => {
    findMyWard.mockResolvedValue({ level: "city", city: "berlin", ward: null });
    render(<FindMyWard cities={CITIES} />);
    await press();
    expect(push).toHaveBeenCalledWith("/berlin");
    expect(status()).toBe("Opening Berlin.");
  });

  it("a position outside every city is an answer: it names the nearest city and does not navigate", async () => {
    findMyWard.mockResolvedValue({ level: "none", city: null, ward: null, nearest: { city: "berlin", distanceKm: 312 } });
    render(<FindMyWard cities={CITIES} />);
    await press();
    expect(push).not.toHaveBeenCalled();
    expect(status()).toContain("outside the cities WeatherWarden covers");
    expect(status()).toContain("312 km away");
    expect(screen.getByRole("link", { name: "Berlin" })).toHaveAttribute("href", "/berlin");
  });

  it.each<[LocateFailureKind, RegExp]>([
    ["unsupported", /cannot share a position/],
    ["denied", /blocked for this site/],
    ["unavailable", /could not work out its position/],
    ["timeout", /took too long/],
    ["lookup", /lookup failed/],
  ])("words the %s failure and lets the visitor try again", async (kind, text) => {
    findMyWard.mockRejectedValueOnce({ kind });
    render(<FindMyWard cities={CITIES} />);
    await press();
    expect(status()).toMatch(text);
    expect(push).not.toHaveBeenCalled();
    findMyWard.mockResolvedValueOnce({ level: "city", city: "berlin", ward: null });
    await press();
    expect(push).toHaveBeenCalledWith("/berlin");
  });

  it("treats an unexpected error as a failed lookup", async () => {
    findMyWard.mockRejectedValueOnce(new Error("boom"));
    render(<FindMyWard cities={CITIES} />);
    await press();
    expect(status()).toMatch(/lookup failed/);
  });

  it("disables the button while it waits, so a second press cannot start a second request", async () => {
    let resolve!: (a: LocateAnswer) => void;
    findMyWard.mockReturnValue(new Promise<LocateAnswer>((r) => (resolve = r)));
    render(<FindMyWard cities={CITIES} />);
    await press();
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Finding your position");
    await act(async () => resolve({ level: "city", city: "berlin", ward: null }));
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
  });

  it("has no accessibility violations in its idle or failed state", async () => {
    findMyWard.mockRejectedValueOnce({ kind: "denied" });
    const { container } = render(<FindMyWard cities={CITIES} />);
    expect((await axe.run(container)).violations).toEqual([]);
    await press();
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
