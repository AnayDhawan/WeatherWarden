import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import shots from "@/lib/ww/docShots.json";
import DocShot from "./DocShot";

afterEach(cleanup);

describe("DocShot", () => {
  it("draws a placeholder frame with what to capture and the caption by default", () => {
    render(<DocShot what="The Mumbai city page at desktop width." caption="A city page." />);
    const fig = screen.getByTestId("doc-shot");
    expect(fig).toHaveAttribute("data-placeholder", "1");
    expect(screen.getByRole("img", { name: "Screenshot to add: The Mumbai city page at desktop width." })).toBeInTheDocument();
    expect(fig).toHaveTextContent("The Mumbai city page at desktop width.");
    expect(fig.querySelector("figcaption")).toHaveTextContent("A city page.");
  });

  it("draws the picture, with the day it was taken and its data date, when given a shot id", () => {
    render(<DocShot what="x" caption="A city page." id="city" alt="The Mumbai city page" />);
    const fig = screen.getByTestId("doc-shot");
    expect(fig).not.toHaveAttribute("data-placeholder");
    expect(screen.getByAltText("The Mumbai city page")).toHaveAttribute("src", "/docs/city.png");
    expect(fig.querySelector(".ww-shot__frame")).toBeNull();
    expect(fig.querySelector("figcaption")).toHaveTextContent(`Screenshot taken ${shots.city.takenOn}. Data of ${shots.city.dataDate}.`);
  });
});
