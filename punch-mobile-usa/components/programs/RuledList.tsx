import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { Icon } from "@/components/Icon";
import styles from "./RuledList.module.css";

export type RuledItem = {
  title: string;
  detail?: ReactNode;
  /** Internal route, hash or external URL. Without it the row is plain text. */
  href?: string;
  external?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
};

/** A hairline-ruled list: mono index, title, detail, and an arrow when the row is a link. */
export function RuledList({
  items,
  numbered = true,
  size = "md",
  label,
}: {
  items: RuledItem[];
  numbered?: boolean;
  size?: "md" | "lg";
  /** Accessible name for the list. */
  label?: string;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List role="list" className={styles.list} data-size={size} aria-label={label}>
      {items.map((it, i) => {
        const inner = (
          <>
            {numbered ? <span className={styles.idx}>{String(i + 1).padStart(2, "0")}</span> : null}
            <span className={styles.text}>
              <span className={styles.title}>{it.title}</span>
              {it.detail ? <span className={styles.detail}>{it.detail}</span> : null}
            </span>
            {it.href ? (
              <Icon name={it.external ? "link" : "arrow"} className={styles.arrow} size={18} />
            ) : null}
          </>
        );
        const external = it.external || /^https?:/.test(it.href ?? "");
        return (
          <li key={it.title} className={styles.item}>
            {!it.href ? (
              <div className={styles.row} data-numbered={numbered || undefined}>
                {inner}
              </div>
            ) : external ? (
              <a
                href={it.href}
                className={styles.row}
                data-link
                data-numbered={numbered || undefined}
                target="_blank"
                rel="noopener noreferrer"
              >
                {inner}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : it.href.startsWith("#") ? (
              <a href={it.href} className={styles.row} data-link data-numbered={numbered || undefined} onClick={it.onClick}>
                {inner}
              </a>
            ) : (
              <Link href={it.href} className={styles.row} data-link data-numbered={numbered || undefined} onClick={it.onClick}>
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </List>
  );
}
