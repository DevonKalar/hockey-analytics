import { type ReactNode, useId, useState } from "react";

import { cx } from "../../lib/cx";

export interface SegmentedOption<Value extends string> {
  value: Value;
  label: ReactNode;
}

export interface SegmentedProps<Value extends string> {
  /** Accessible name for the group, such as "Game state". */
  label: string;
  /** Two to five options. */
  options: readonly SegmentedOption<Value>[];
  /** Set this to control the selection. */
  value?: Value | undefined;
  /** Initial selection when uncontrolled. Defaults to the first option. */
  defaultValue?: Value | undefined;
  onChange?: ((value: Value) => void) | undefined;
  className?: string | undefined;
}

/**
 * Switches a card or page between mutually exclusive views. Native radio
 * inputs give it arrow-key movement and a single tab stop.
 */
export function Segmented<Value extends string>({
  label,
  options,
  value,
  defaultValue,
  onChange,
  className,
}: SegmentedProps<Value>) {
  const name = useId();
  const [ownValue, setOwnValue] = useState(defaultValue);
  // Options can load late or drop the picked one. Something stays selected.
  const ownValueOffered = options.some((option) => option.value === ownValue);
  const selected = value ?? (ownValueOffered ? ownValue : options[0]?.value);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        "inline-flex max-w-full flex-wrap gap-0.5 rounded-sm bg-surface-200 p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cx(
            "relative inline-flex h-7 cursor-pointer items-center rounded-xs px-3",
            "font-display text-data font-semibold tracking-[0.06em] uppercase",
            "text-ink-muted hover:text-ink",
            "has-checked:bg-surface-100 has-checked:text-ink",
            "has-checked:shadow-[inset_0_-2px_0_var(--color-red)]",
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
            // Forced colours drop the shadow and fills that mark the selection.
            "forced-colors:has-checked:border-b-2 forced-colors:has-checked:border-[Highlight]",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === selected}
            onChange={() => {
              setOwnValue(option.value);
              onChange?.(option.value);
            }}
            className="absolute inset-0 m-0 cursor-pointer appearance-none opacity-0"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
