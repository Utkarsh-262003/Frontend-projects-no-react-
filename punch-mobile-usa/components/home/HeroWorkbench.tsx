"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { CoverageChecker } from "@/components/CoverageChecker";
import { Icon } from "@/components/Icon";
import { ImeiChecker } from "@/components/ImeiChecker";
import { UsMap } from "@/components/UsMap";
import { TIER_LABEL, type CoverageResult } from "@/lib/zip";
import styles from "./Home.module.css";

const TABS = [
  { id: "coverage", label: "Check coverage" },
  { id: "phone", label: "Check my phone" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function HeroWorkbench() {
  const [tab, setTab] = useState<TabId>("coverage");
  const [hit, setHit] = useState<CoverageResult | null>(null);
  const ok = hit && hit.ok ? hit : null;

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next.id);
    document.getElementById(`hero-tab-${next.id}`)?.focus();
  }

  return (
    <section className={`${styles.hero} on-ink`} aria-labelledby="hero-title">
      <div className={`wrap ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Prepaid 5G wireless · No contract · No credit check</p>
          <h1 id="hero-title" className={`display ${styles.heroTitle}`}>
            Punch in your&nbsp;ZIP<span className={styles.stop}>.</span>
          </h1>
          <p className="lede">
            Unlimited talk and text on every plan, 5G where you live, and your number comes with you. Check your signal
            and your phone right here — switching takes minutes.
          </p>

          <div className={styles.bench}>
            <div role="tablist" aria-label="Quick checks" className="seg">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  id={`hero-tab-${t.id}`}
                  type="button"
                  role="tab"
                  className="seg__btn"
                  aria-selected={tab === t.id}
                  aria-controls={`hero-panel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  onKeyDown={onTabKey}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div
              id="hero-panel-coverage"
              role="tabpanel"
              aria-labelledby="hero-tab-coverage"
              hidden={tab !== "coverage"}
              className={styles.benchPanel}
            >
              <CoverageChecker onResult={setHit} />
            </div>
            <div
              id="hero-panel-phone"
              role="tabpanel"
              aria-labelledby="hero-tab-phone"
              hidden={tab !== "phone"}
              className={styles.benchPanel}
            >
              <ImeiChecker />
            </div>
          </div>

          <p className={styles.heroLinks}>
            <Link href="/activate" className="link small">
              <Icon name="sim" size={16} /> Have a SIM? Activate it
            </Link>
            <Link href="/refill" className="link small">
              <Icon name="refresh" size={16} /> Refill a line
            </Link>
          </p>
        </div>

        <div className={styles.heroMap}>
          <UsMap
            state={ok?.state ?? null}
            tier={ok?.tier ?? null}
            caption={
              ok
                ? `ZIP ${ok.zip} · ${ok.stateName} · ${TIER_LABEL[ok.tier]} · sample estimate`
                : "5G & 4G LTE nationwide · enter a ZIP to light your state"
            }
          />
          <ul role="list" className={styles.legend} aria-label="Map legend">
            <li>
              <span className={styles.swatch} data-tier="5g-plus" /> 5G Ultra
            </li>
            <li>
              <span className={styles.swatch} data-tier="5g" /> 5G
            </li>
            <li>
              <span className={styles.swatch} data-tier="lte" /> 4G LTE
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
