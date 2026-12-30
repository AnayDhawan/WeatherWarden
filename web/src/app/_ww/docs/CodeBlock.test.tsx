import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CodeBlock from "./CodeBlock";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("CodeBlock", () => {
  it("shows the code in a focusable box with a copy button beside it", () => {
    render(<CodeBlock code={"curl https://example.test/a\ncurl https://example.test/b"} label="API calls" language="bash" />);
    const pre = screen.getByLabelText("API calls");
    expect(pre.tagName).toBe("PRE");
    expect(pre).toHaveAttribute("tabindex", "0");
    expect(pre.textContent).toBe("curl https://example.test/a\ncurl https://example.test/b");
    expect(screen.getByRole("button", { name: "Copy API calls" })).toHaveTextContent("copy");
  });

  it("copies the exact text, says so for a moment, then goes back", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<CodeBlock code="npm install weatherwarden" label="Install" />);
    const button = screen.getByRole("button", { name: "Copy Install" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith("npm install weatherwarden");
    expect(button).toHaveTextContent("copied");
    expect(screen.getByRole("status")).toHaveTextContent("Copied to the clipboard");
    act(() => void vi.advanceTimersByTime(2000));
    expect(button).toHaveTextContent("copy");
  });

  it("stays quiet when the browser refuses the clipboard", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    render(<CodeBlock code="x" label="Code" />);
    const button = screen.getByRole("button", { name: "Copy Code" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(button).toHaveTextContent("copy");
  });
});
