import type { ReactNode } from "react";
import styles from "./Split.module.css";

/**
 * Left-flush section spine: an indexed head (mono number, label, h2, lede) in a narrow
 * column, content in the wide one. Collapses to one column below 960px.
 */
export function Split({
  index,
  label,
  title,
  lede,
  headId,
  after,
  children,
  sticky = true,
}: {
  index: string;
  label: string;
  title: ReactNode;
  lede?: ReactNode;
  /** id for the h2, so the section can be aria-labelledby it. */
  headId?: string;
  /** Extra content under the lede in the head column. */
  after?: ReactNode;
  children: ReactNode;
  sticky?: boolean;
}) {
  return (
    <div className={styles.split}>
      <header className={styles.head} data-sticky={sticky || undefined}>
        <p className={`eyebrow ${styles.kicker}`}>
          <span className="mono">{index}</span>
          <i aria-hidden="true" />
          <span>{label}</span>
        </p>
        <h2 id={headId} className={`h2 ${styles.title}`}>
          {title}
        </h2>
        {lede ? <p className={`lede ${styles.lede}`}>{lede}</p> : null}
        {after ? <div className={styles.after}>{after}</div> : null}
      </header>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

/** The same indexed kicker, for sections that don't use the split layout. */
export function Kicker({ index, label }: { index: string; label: string }) {
  return (
    <p className={`eyebrow ${styles.kicker}`}>
      <span className="mono">{index}</span>
      <i aria-hidden="true" />
      <span>{label}</span>
    </p>
  );
}
