// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.join(import.meta.dirname, "theme.css"), "utf8");

/** The custom properties declared in the block that `selector` opens. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`theme.css has no "${selector}" block`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/--fc-([\w-]+):\s*([^;]+);/g)].map((match) => [
      match[1]!,
      match[2]!.trim(),
    ]),
  );
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const shared = block(":root");
const arena = block('[data-theme="arena"]');
const ice = block('[data-theme="ice"]');

const surfaces = ["surface-000", "surface-100", "surface-200"];
const on = (foreground: string, backgrounds: string[]) =>
  backgrounds.map((background) => [foreground, background] as const);

const textPairs = [
  ...["ink", "ink-muted", "red-text", "gold-text", "steel"].flatMap((name) =>
    on(name, surfaces),
  ),
  ...on("ink", ["gold-soft", "red-soft", "steel-soft"]),
  ...on("ink-muted", ["gold-soft"]),
  ...on("red-text", ["red-soft", "gold-soft"]),
  ...on("steel", ["gold-soft", "steel-soft"]),
  ...on("gold-text", ["gold-soft"]),
  ["on-red", "red"],
  ["on-red", "red-hover"],
  ["on-gold", "gold"],
  ["on-gold", "gold-hover"],
] as const;

const uiPairs = [
  ...on("line-strong", surfaces),
  ...on("focus", surfaces),
  ["red", "surface-100"],
] as const;

it("defines the same tokens in both themes", () => {
  expect(Object.keys(ice).sort()).toEqual(Object.keys(arena).sort());
});

describe.each([
  ["arena", { ...shared, ...arena }],
  ["ice", { ...shared, ...ice }],
])("%s", (_name, tokens) => {
  it.each(textPairs)("%s on %s reads at 4.5:1", (foreground, background) => {
    expect(
      contrast(tokens[foreground]!, tokens[background]!),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(uiPairs)("%s on %s shows at 3:1", (foreground, background) => {
    expect(
      contrast(tokens[foreground]!, tokens[background]!),
    ).toBeGreaterThanOrEqual(3);
  });
});
