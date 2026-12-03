import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

/** Nothing here yet: four unpunched holes, a plain sentence, and the next step. */
export function EmptyState({
  title,
  children,
  actions,
}: {
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <span className={styles.holes} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {children ? <p className={styles.body}>{children}</p> : null}
      </div>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
