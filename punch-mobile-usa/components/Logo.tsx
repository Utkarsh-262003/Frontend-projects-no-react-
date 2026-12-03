import Link from "next/link";
import styles from "./Logo.module.css";

/** The mark: a ticket with one hole punched through it, signal radiating toward the hole. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={styles.mark}>
      <path
        fillRule="evenodd"
        d="M7 0h18a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7ZM22 5a5 5 0 1 0 0 10a5 5 0 0 0 0-10Z"
        fill="var(--punch)"
      />
      <g fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round">
        <path className={styles.arc} pathLength={1} d="M6.5 19.5a6 6 0 0 1 6 6" />
        <path className={`${styles.arc} ${styles.arc2}`} pathLength={1} d="M6.5 13a12.5 12.5 0 0 1 12.5 12.5" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/", sub = true }: { href?: string; sub?: boolean }) {
  return (
    <Link href={href} className={styles.logo} aria-label="Punch Mobile USA — home">
      <Mark />
      <span className={styles.words}>
        <span className={styles.word}>Punch</span>
        {sub ? <span className={styles.sub}>Mobile USA</span> : null}
      </span>
    </Link>
  );
}
