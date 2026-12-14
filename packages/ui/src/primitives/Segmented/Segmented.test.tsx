import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Segmented } from "./Segmented";

const options = [
  { value: "5v5", label: "5v5" },
  { value: "pp", label: "PP" },
  { value: "pk", label: "PK" },
] as const;

const radio = (name: string) => screen.getByRole("radio", { name });

describe("Segmented", () => {
  it("names the group and selects the first option by default", () => {
    render(<Segmented label="Game state" options={options} />);

    expect(
      screen.getByRole("radiogroup", { name: "Game state" }),
    ).toBeVisible();
    expect(radio("5v5")).toBeChecked();
  });

  it("keeps its own selection and reports changes", async () => {
    const onChange = vi.fn();
    render(
      <Segmented
        label="Game state"
        options={options}
        defaultValue="pp"
        onChange={onChange}
      />,
    );
    expect(radio("PP")).toBeChecked();

    await userEvent.click(radio("PK"));

    expect(radio("PK")).toBeChecked();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("pk");
  });

  it("shows only the value it is given when controlled", async () => {
    const onChange = vi.fn();
    render(
      <Segmented
        label="Game state"
        options={options}
        value="5v5"
        onChange={onChange}
      />,
    );

    await userEvent.click(radio("PP"));

    expect(onChange).toHaveBeenCalledWith("pp");
    expect(radio("5v5")).toBeChecked();
  });

  it("is one tab stop, and arrow keys move the selection", async () => {
    render(<Segmented label="Game state" options={options} />);

    await userEvent.tab();
    expect(radio("5v5")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");

    expect(radio("PP")).toHaveFocus();
    expect(radio("PP")).toBeChecked();
  });

  it("keeps two groups on a page independent", async () => {
    render(
      <>
        <Segmented label="First" options={options} />
        <Segmented label="Second" options={options} />
      </>,
    );
    const [first, second] = screen.getAllByRole("radio", { name: "PP" });

    await userEvent.click(first!);
    await userEvent.click(second!);

    expect(first).toBeChecked();
    expect(second).toBeChecked();
  });

  it("selects the first option when the options arrive late", () => {
    const { rerender } = render(<Segmented label="Game state" options={[]} />);

    rerender(<Segmented label="Game state" options={options} />);

    expect(radio("5v5")).toBeChecked();
  });

  it("selects the default when the options arrive late", () => {
    const { rerender } = render(
      <Segmented label="Game state" options={[]} defaultValue="pp" />,
    );

    rerender(
      <Segmented label="Game state" options={options} defaultValue="pp" />,
    );

    expect(radio("PP")).toBeChecked();
  });

  it("falls back to the first option when the selected one goes", async () => {
    const { rerender } = render(
      <Segmented label="Game state" options={options} />,
    );
    await userEvent.click(radio("PK"));

    rerender(<Segmented label="Game state" options={options.slice(0, 2)} />);

    expect(radio("5v5")).toBeChecked();
  });
});
