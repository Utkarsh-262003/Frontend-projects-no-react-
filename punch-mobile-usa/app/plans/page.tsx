import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { ADD_ONS, FAQS, INCLUDED, MULTI_LINE, PLANS } from "@/lib/data";
import { PlansBoard } from "./PlansBoard";
import styles from "./plans.module.css";

export const metadata: Metadata = {
  title: "Plans",
  description:
    "Four prepaid 5G plans with unlimited talk and text. No contract, no credit check, and every line is cheaper from three lines up.",
};

const FROM = Math.min(...PLANS.map((p) => p.price));
const PLAN_FAQS = FAQS.filter((f) => f.topic === "Plans");

export default function PlansPage() {
  return (
    <>
      <PageHead
        crumb="Plans"
        title="Four plans. No contract."
        lede="Unlimited talk and text on every one. Pick the data you need, add lines to bring the price down, and change plans whenever you like."
        aside={
          <dl className={styles.headSpec}>
            <div>
              <dt className="eyebrow">Plans</dt>
              <dd>{PLANS.length}</dd>
            </div>
            <div>
              <dt className="eyebrow">From</dt>
              <dd>
                ${FROM}
                <span className={styles.headUnit}>/mo per line</span>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">{MULTI_LINE.minLines}+ lines</dt>
              <dd>
                −${MULTI_LINE.discountPerLine}
                <span className={styles.headUnit}>every line</span>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Contract</dt>
              <dd>None</dd>
            </div>
          </dl>
        }
      />

      <PlansBoard />

      <section className="section on-paper-2" aria-labelledby="included-title">
        <div className={`wrap ${styles.split}`}>
          <div className={styles.splitHead}>
            <p className="eyebrow">Standard on all four</p>
            <h2 id="included-title" className="h2">
              Every plan includes.
            </h2>
            <p className="muted">The plan only changes how much high-speed data and hotspot you get.</p>
          </div>
          <dl className={styles.spec}>
            {INCLUDED.map((item, i) => (
              <div key={item.label} className={styles.specRow}>
                <dt>
                  <span className={styles.specNo}>{String(i + 1).padStart(2, "0")}</span>
                  {item.label}
                </dt>
                <dd>{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" aria-labelledby="addons-title">
        <div className={`wrap ${styles.split}`}>
          <div className={styles.splitHead}>
            <p className="eyebrow">Add-ons</p>
            <h2 id="addons-title" className="h2">
              Need more this month?
            </h2>
            <p className="muted">
              Top up without changing plans. Add-ons last until your plan renews, and you buy them on the Refill page
              with just your Punch number.
            </p>
            <Link href="/refill" className="link">
              Buy add-ons on Refill <Icon name="arrow" className="arrow" size={16} />
            </Link>
          </div>
          <ul role="list" className={styles.addons}>
            {ADD_ONS.map((a) => (
              <li key={a.id} className={styles.addon}>
                <div>
                  <p className={styles.addonName}>{a.name}</p>
                  <p className="small muted">{a.detail}</p>
                </div>
                <p className={styles.addonPrice}>
                  <span className="num">${a.price}</span>
                  <span className={styles.addonUnit}>each</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-title">
        <div className={`wrap ${styles.split} ${styles.faqSplit}`}>
          <div className={styles.splitHead}>
            <p className="eyebrow">Plan questions</p>
            <h2 id="faq-title" className="h2">
              Before you pick.
            </h2>
            <Link href="/support" className="link">
              More answers in Support <Icon name="arrow" className="arrow" size={16} />
            </Link>
          </div>
          <div className="faq">
            {PLAN_FAQS.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <div>
                  <p>{f.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="wrap">
          <div className={styles.fine}>
            <p>
              Taxes and fees may apply. Multi-line pricing applies from {MULTI_LINE.minLines} lines on one account, up
              to {MULTI_LINE.maxLines}.
            </p>
            <p>Prices, data amounts and add-ons on this page are sample pricing for the preview build.</p>
          </div>
        </div>
      </section>
    </>
  );
}
