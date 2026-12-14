import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatTile } from "./StatTile";

/** The delta line as a screen reader hears it, without the hidden arrow. */
function spokenDelta(container: HTMLElement) {
  const delta = container.querySelector("[data-direction]")!.cloneNode(true);
  const element = delta as HTMLElement;
  element.querySelectorAll("[aria-hidden]").forEach((node) => node.remove());
  return element.textContent.trim();
}

describe("StatTile", () => {
  it("shows the label, value, unit and rank", () => {
    render(<StatTile label="xGF% · 5v5" value="54.2" unit="%" rank="4th" />);

    expect(screen.getByText("xGF% · 5v5")).toBeVisible();
    expect(screen.getByText("54.2")).toBeVisible();
    expect(screen.getByText("%")).toBeVisible();
    expect(screen.getByText("4th")).toBeVisible();
  });

  it.each([
    { delta: 3.1, direction: "up", arrow: "▲", spoken: "+3.1 vs lg" },
    { delta: -2.4, direction: "down", arrow: "▼", spoken: "-2.4 vs lg" },
    { delta: 0, direction: "level", arrow: "■", spoken: "0 vs lg" },
  ])("marks a delta of $delta as $direction", (expected) => {
    const { container } = render(
      <StatTile
        label="PP"
        value="18.9"
        delta={expected.delta}
        deltaLabel="vs lg"
      />,
    );

    const delta = container.querySelector("[data-direction]")!;
    expect(delta).toHaveAttribute("data-direction", expected.direction);
    expect(delta).toHaveTextContent(expected.arrow);
    expect(spokenDelta(container)).toBe(expected.spoken);
  });

  it("formats the delta and keeps the plus sign", () => {
    const { container } = render(
      <StatTile
        label="xGF/60"
        value="2.91"
        delta={0.4}
        formatDelta={(delta) => delta.toFixed(2)}
      />,
    );

    expect(spokenDelta(container)).toBe("+0.40");
  });

  it("leaves out the delta when there is none", () => {
    const { container } = render(<StatTile label="GP" value="31" />);

    expect(container.querySelector("[data-direction]")).toBeNull();
  });

  it("rounds a calculated delta by default", () => {
    const { container } = render(
      <StatTile label="xGF%" value="54.2" delta={54.2 - 51.1} />,
    );

    expect(spokenDelta(container)).toBe("+3.1");
  });

  it.each([0.004, -0.004])(
    "shows a delta of %s that rounds to zero as level",
    (delta) => {
      const { container } = render(
        <StatTile
          label="xGF/60"
          value="2.91"
          delta={delta}
          formatDelta={(value) => value.toFixed(2)}
        />,
      );

      const element = container.querySelector("[data-direction]")!;
      expect(element).toHaveAttribute("data-direction", "level");
      expect(spokenDelta(container)).toBe("0.00");
    },
  );

  it("leaves out a delta that is not a number", () => {
    const { container } = render(
      <StatTile label="P/60" value="0.00" delta={Number.NaN} />,
    );

    expect(container.querySelector("[data-direction]")).toBeNull();
  });
});
