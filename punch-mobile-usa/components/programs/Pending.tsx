import styles from "./Pending.module.css";

/** Static placeholder shown until the store has loaded from localStorage. */
export function Pending({ label = "Loading" }: { label?: string }) {
  return (
    <section className="section--tight" aria-busy="true">
      <div className="wrap">
        <p className="sr-only">{label}…</p>
        <div className={styles.sk} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </section>
  );
}
