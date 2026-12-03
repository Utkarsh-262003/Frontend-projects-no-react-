import type { ReactNode } from "react";
import type { Faq } from "@/lib/data";
import styles from "./FaqList.module.css";

export const faqId = (q: string): string =>
  "faq-" +
  q
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Search terms, lower-cased, with straight quotes so "don't" finds "Don’t". */
export const searchTerms = (query: string): string[] =>
  query
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

export function matchesFaq(f: Faq, terms: string[]): boolean {
  if (!terms.length) return true;
  const hay = `${f.q} ${f.a}`.toLowerCase().replace(/[’‘]/g, "'");
  return terms.every((t) => hay.includes(t));
}

function highlight(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text;
  const escaped = terms
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]"))
    .sort((a, b) => b.length - a.length);
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(re);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <mark key={i} className={styles.mark}>
        {p}
      </mark>
    ) : (
      p
    ),
  );
}

/** FAQ accordion in the global `.faq` pattern, with optional search highlighting and topic tags. */
export function FaqList({
  items,
  terms = [],
  showTopic = false,
}: {
  items: Faq[];
  terms?: string[];
  showTopic?: boolean;
}) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q} id={faqId(f.q)} className={styles.item}>
          <summary>
            <span className={styles.q}>{highlight(f.q, terms)}</span>
            {showTopic ? <span className={`eyebrow ${styles.topic}`}>{f.topic}</span> : null}
          </summary>
          <div>{highlight(f.a, terms)}</div>
        </details>
      ))}
    </div>
  );
}
