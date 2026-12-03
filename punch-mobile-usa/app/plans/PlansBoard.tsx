"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Icon } from "@/components/Icon";
import { InView } from "@/components/InView";
import { PlanTicket } from "@/components/PlanTicket";
import { linePrice, MULTI_LINE, PLANS, planById, type Plan, type PlanId } from "@/lib/data";
import { money, useStore } from "@/lib/store";
import styles from "./plans.module.css";

const FEATURED = PLANS.find((p) => p.featured) ?? PLANS[0];
const COUNTS = Array.from({ length: MULTI_LINE.maxLines }, (_, i) => i + 1);

/** Every feature any plan lists, in first-seen order — the rows of the comparison. */
const FEATURE_ROWS = PLANS.flatMap((p) => p.features).filter((f, i, all) => all.indexOf(f) === i);

/** A plan that lists the premium tier of a feature also has the base feature; show it as such, not as a gap. */
const UPGRADES: Record<string, { feature: string; label: string }> = {
  "5G access": { feature: "Premium 5G data", label: "Premium" },
};

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

/**
 * Line-count selector driving the tickets, the live estimate and the comparison table.
 * Choosing a plan adds that many lines (up to the 5-line cap) and opens checkout.
 */
export function PlansBoard() {
  const uid = useId();
  const router = useRouter();
  const { cart, hydrated, addLine, updateLine } = useStore();
  const [lines, setLines] = useState(1);
  const [estimateId, setEstimateId] = useState<PlanId>(FEATURED.id);

  const estimate = planById(estimateId) ?? FEATURED;
  const each = linePrice(estimate, lines);
  const total = each * lines;
  const saved = (estimate.price - each) * lines;
  const toDiscount = MULTI_LINE.minLines - lines;

  const inCart = hydrated ? cart.length : 0;
  const room = MULTI_LINE.maxLines - inCart;
  const adding = Math.min(lines, room);

  function choose(plan: Plan) {
    if (adding < 1) return;
    for (let i = 0; i < adding; i++) {
      const line = addLine(plan.id);
      // The store prefills the last checked IMEI on new BYOD lines; one phone can only be on one line.
      if (line && line.device.kind === "byod" && line.device.imei) {
        const imei = line.device.imei;
        const dupe = i > 0 || cart.some((l) => l.device.kind === "byod" && l.device.imei === imei);
        if (dupe) updateLine(line.id, { device: { kind: "byod" } });
      }
    }
    router.push("/checkout");
  }

  return (
    <section className="section--tight" aria-labelledby={`${uid}-board`}>
      <div className="wrap">
        <div className={styles.boardHead}>
          <div>
            <p className="eyebrow">Price it by the line</p>
            <h2 id={`${uid}-board`} className="h2">
              How many lines?
            </h2>
          </div>
          <p className={`muted ${styles.boardNote}`}>
            Lines can be on different plans. From {MULTI_LINE.minLines} lines, every line is{" "}
            {money(MULTI_LINE.discountPerLine)} a month cheaper.
          </p>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.tool}>
            <span id={`${uid}-lines`} className="eyebrow">
              Lines on the account
            </span>
            <div className={`seg ${styles.countSeg}`} role="group" aria-labelledby={`${uid}-lines`}>
              {COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`seg__btn ${styles.countBtn}`}
                  aria-pressed={n === lines}
                  aria-label={`${n} ${plural(n, "line")}`}
                  onClick={() => setLines(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className={styles.toolHint}>
              {toDiscount > 0 ? (
                <>
                  Add {toDiscount} more {plural(toDiscount, "line")} and every line drops{" "}
                  {money(MULTI_LINE.discountPerLine)}.
                </>
              ) : (
                <>
                  <span className={styles.liveDot} aria-hidden="true" />
                  Multi-line pricing on: {money(MULTI_LINE.discountPerLine)} off every line.
                </>
              )}
            </p>
          </div>

          <div className={styles.estimate}>
            <div className={styles.estimateLabel}>
              <label htmlFor={`${uid}-plan`} className="eyebrow">
                Estimate for
              </label>
              <select
                id={`${uid}-plan`}
                className={`select ${styles.planSelect}`}
                value={estimateId}
                onChange={(e) => setEstimateId(e.target.value as PlanId)}
              >
                {PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <p className={styles.summary} aria-live="polite">
              {lines} {plural(lines, "line")} on {estimate.name} — <span className="num">{money(total)}</span>/mo
              total
              {saved > 0 ? (
                <>
                  , <span className="accent-text num">{money(saved)} saved</span>
                </>
              ) : null}
            </p>
            <p className={`mono ${styles.math}`}>
              {lines} × {money(each)}
              {saved > 0 ? (
                <>
                  {" "}
                  · was {lines} × {money(estimate.price)}
                </>
              ) : null}
            </p>
          </div>
        </div>

        <InView className="tickets" threshold={0.15}>
          {PLANS.map((p) =>
            room < 1 ? (
              <PlanTicket key={p.id} plan={p} lines={lines} />
            ) : (
              <PlanTicket
                key={p.id}
                plan={p}
                lines={lines}
                cta={adding > 1 ? `${adding} lines on ${p.name}` : `Choose ${p.name}`}
                onChoose={choose}
              />
            ),
          )}
        </InView>

        {inCart > 0 ? (
          <p className={styles.cartNote}>
            <Icon name="cart" size={16} />
            <span>
              Your cart has {inCart} {plural(inCart, "line")}.{" "}
              {room > 0
                ? `Choosing a plan adds ${adding === 1 ? "a line" : `${adding} lines`} to it.`
                : `That’s the ${MULTI_LINE.maxLines}-line maximum.`}
            </span>
            <Link href="/checkout" className="link">
              Go to checkout
            </Link>
          </p>
        ) : null}

        <div className={styles.compareHead}>
          <div>
            <p className="eyebrow">
              Prices for {lines} {plural(lines, "line")}
            </p>
            <h2 className="h2">Side by side.</h2>
          </div>
        </div>

        <div className={`table-wrap ${styles.compareWrap}`}>
          <table className={`table ${styles.compare}`}>
            <caption className="sr-only">
              Plan comparison, priced for {lines} {plural(lines, "line")}
            </caption>
            <thead>
              <tr>
                <td className={styles.corner} />
                {PLANS.map((p) => (
                  <th key={p.id} scope="col" data-featured={p.featured || undefined}>
                    <span className={styles.colNo}>No. {p.no}</span>
                    <span className={styles.colName}>{p.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Price per line</th>
                {PLANS.map((p) => {
                  const price = linePrice(p, lines);
                  return (
                    <td key={p.id} data-featured={p.featured || undefined}>
                      <span className={styles.big}>{money(price)}</span>
                      <span className={styles.per}>/mo</span>
                      {price < p.price ? <s className={styles.was}>{money(p.price)}</s> : null}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">
                  Monthly total, {lines} {plural(lines, "line")}
                </th>
                {PLANS.map((p) => (
                  <td key={p.id} data-featured={p.featured || undefined} className="mono">
                    {money(linePrice(p, lines) * lines)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">High-speed data</th>
                {PLANS.map((p) => (
                  <td key={p.id} data-featured={p.featured || undefined} className={styles.strong}>
                    {p.data}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Hotspot</th>
                {PLANS.map((p) => (
                  <td key={p.id} data-featured={p.featured || undefined}>
                    {p.hotspot}
                  </td>
                ))}
              </tr>
              <tr className={styles.groupRow}>
                <th colSpan={PLANS.length + 1}>
                  Features
                </th>
              </tr>
              {FEATURE_ROWS.map((f) => (
                <tr key={f}>
                  <th scope="row">{f}</th>
                  {PLANS.map((p) => {
                    const has = p.features.includes(f);
                    const upgrade = !has && UPGRADES[f] && p.features.includes(UPGRADES[f].feature) ? UPGRADES[f] : null;
                    return (
                      <td key={p.id} data-featured={p.featured || undefined}>
                        {has ? (
                          <Icon name="check" size={18} className={styles.yes} title="Included" />
                        ) : upgrade ? (
                          <span className={styles.upgrade}>
                            <Icon name="check" size={18} className={styles.yes} title="Included" />
                            {upgrade.label}
                          </span>
                        ) : (
                          <Icon name="minus" size={18} className={styles.no} title="Not included" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.scrollHint} aria-hidden="true">
          Swipe the table to compare all four <Icon name="arrow" size={14} />
        </p>
      </div>
    </section>
  );
}
