import Link from "next/link";
import { Icon } from "@/components/Icon";
import s from "./SelfService.module.css";

export type NextLink = { href: string; title: string; detail?: string };

/** A ruled, numbered list of “where to go next” rows. Works on paper and inside `.on-ink`. */
export function NextLinks({ items }: { items: NextLink[] }) {
  return (
    <ol role="list" className={s.next}>
      {items.map((it, i) => (
        <li key={it.href}>
          <Link href={it.href} className={s.nextLink}>
            <span className={s.nextNo}>{String(i + 1).padStart(2, "0")}</span>
            <span className={s.nextText}>
              <span className={s.nextTitle}>{it.title}</span>
              {it.detail ? <span className={s.nextDetail}>{it.detail}</span> : null}
            </span>
            <Icon name="arrow" className={s.nextArrow} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
