import { cx } from "../../lib/cx";

export interface DataCreditProps {
  className?: string | undefined;
}

/** MoneyPuck's terms ask for this credit wherever its data is shown. */
export function DataCredit({ className }: DataCreditProps) {
  return (
    <p className={cx("font-mono text-data-sm text-ink-muted", className)}>
      Data:{" "}
      <a
        href="https://moneypuck.com"
        className="rounded-xs underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        MoneyPuck.com
      </a>
    </p>
  );
}
