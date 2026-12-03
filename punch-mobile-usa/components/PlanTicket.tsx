"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { linePrice, MULTI_LINE, type Plan } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import styles from "./PlanTicket.module.css";

/**
 * A plan, printed as a punched ticket. The number of punched holes = how much plan you get.
 * Place tickets inside a `.tickets` grid (or any element) — the side notches take the
 * colour of the surrounding background automatically.
 *
 * Default action: add a line with this plan to the cart and go to checkout.
 */
export function PlanTicket({
  plan,
  lines = 1,
  cta,
  onChoose,
  headingLevel = 3,
}: {
  plan: Plan;
  /** Line count used for multi-line pricing. */
  lines?: number;
  cta?: string;
  onChoose?: (plan: Plan) => void;
  headingLevel?: 2 | 3;
}) {
  const router = useRouter();
  const { addLine, cart } = useStore();
  const [punching, setPunching] = useState(false);
  const price = linePrice(plan, lines);
  const discounted = price < plan.price;
  const H = headingLevel === 2 ? "h2" : "h3";
  const full = cart.length >= MULTI_LINE.maxLines;

  function choose() {
    if (onChoose) return onChoose(plan);
    setPunching(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        addLine(plan.id);
        router.push("/checkout");
      },
      reduce ? 0 : 280,
    );
  }

  return (
    <article
      className={`${styles.ticket} ${plan.featured ? "on-ink" : ""}`}
      data-featured={plan.featured || undefined}
      data-punching={punching || undefined}
      aria-labelledby={`plan-${plan.id}`}
    >
      <div className={styles.top}>
        <span className={styles.topLeft}>
          <span className="eyebrow">No. {plan.no}</span>
          {plan.featured ? <span className="badge badge--punch">Our pick</span> : null}
        </span>
        <span className={styles.holes} role="img" aria-label={`Plan level ${plan.punch} of 4`}>
          {[1, 2, 3, 4].map((i) => (
            <i key={i} data-punched={i <= plan.punch} />
          ))}
        </span>
      </div>

      <H id={`plan-${plan.id}`} className={styles.name}>
        {plan.name}
      </H>
      <p className={styles.tagline}>{plan.tagline}</p>

      <p className={styles.price}>
        <span className={styles.dollar}>$</span>
        <span className="num">{price}</span>
        <span className={styles.per}>/mo</span>
      </p>
      <p className={styles.priceNote}>
        {discounted ? (
          <>
            per line with {lines} lines · <s>${plan.price}</s>
          </>
        ) : (
          <>
            per line · ${linePrice(plan, MULTI_LINE.minLines)} each with {MULTI_LINE.minLines}+ lines
          </>
        )}
      </p>

      <div className={styles.perf} aria-hidden="true" />

      <dl className={styles.specs}>
        <div>
          <dt>High-speed data</dt>
          <dd>{plan.data}</dd>
        </div>
        <div>
          <dt>Hotspot</dt>
          <dd>{plan.hotspot}</dd>
        </div>
      </dl>

      <ul role="list" className={styles.features}>
        {plan.features.map((f) => (
          <li key={f}>
            <Icon name="check" size={16} />
            {f}
          </li>
        ))}
      </ul>

      <button
        type="button"
        className={`btn ${plan.featured ? "btn--primary" : "btn--solid"} btn--block ${styles.cta}`}
        onClick={choose}
        disabled={(full && !onChoose) || punching}
        aria-busy={punching || undefined}
      >
        {full && !onChoose ? "Cart is full (5 lines)" : (cta ?? `Choose ${plan.name}`)}
        {!punching && !(full && !onChoose) ? <Icon name="arrow" className="arrow" /> : null}
      </button>
      <span className={styles.stamp} aria-hidden="true" />
    </article>
  );
}
