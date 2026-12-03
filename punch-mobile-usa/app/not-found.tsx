import Link from "next/link";
import { Icon } from "@/components/Icon";
import styles from "./not-found.module.css";

export const metadata = { title: "No signal" };

export default function NotFound() {
  return (
    <section className={`${styles.wrap} on-ink`}>
      <div className={`wrap ${styles.grid}`}>
        <svg className={styles.art} viewBox="0 0 240 200" aria-hidden="true" focusable="false">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              className={styles.bar}
              x={20 + i * 40}
              y={170 - (i + 1) * 30}
              width="26"
              height={(i + 1) * 30}
              rx="3"
              style={i ? { animationDelay: `${0.25 + (4 - i) * 0.16}s` } : undefined}
            />
          ))}
          <g className={styles.cross}>
            <path d="M100 30l40 40M140 30l-40 40" />
          </g>
          <line x1="0" y1="176" x2="240" y2="176" className={styles.ground} />
        </svg>
        <div className={styles.copy}>
          <p className="eyebrow">Error 404 · no service</p>
          <h1 className="display">No signal here.</h1>
          <p className="lede">This page dropped off the network. The link may be old, or the page moved.</p>
          <div className={styles.actions}>
            <Link href="/" className="btn btn--primary btn--lg">
              Back to home <Icon name="arrow" className="arrow" />
            </Link>
            <Link href="/support" className="link">
              Get help
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
