"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { DEMO_INPUTS } from "@/lib/validate";
import { estimateCoverage, TIER_DETAIL, TIER_LABEL, type CoverageResult } from "@/lib/zip";
import { Icon } from "./Icon";
import { SignalBars } from "./SignalBars";
import styles from "./Checker.module.css";

/**
 * ZIP → coverage estimate. Works standalone, or reports results upward
 * (`onResult`) so a sibling <UsMap> can light the state.
 */
export function CoverageChecker({
  onResult,
  size = "lg",
  showResult = true,
  next = true,
}: {
  onResult?: (r: CoverageResult | null) => void;
  size?: "lg" | "md";
  showResult?: boolean;
  /** Show the "see plans / check phone" follow-ups after a hit. */
  next?: boolean;
}) {
  const id = useId();
  const [zip, setZip] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CoverageResult | null>(null);

  function run(value: string) {
    const r = estimateCoverage(value);
    if (!r.ok) {
      setResult(r);
      onResult?.(r);
      return;
    }
    setBusy(true);
    // Simulated lookup latency so the result reads as a check, not a toggle.
    window.setTimeout(() => {
      setBusy(false);
      setResult(r);
      onResult?.(r);
    }, 550);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(zip);
  }

  const error = result && !result.ok ? result.error : null;

  return (
    <div className={styles.checker} data-size={size}>
      <form onSubmit={submit} noValidate>
        <label htmlFor={`${id}-zip`} className="field__label">
          ZIP code
        </label>
        <div className={`inline-form ${styles.row}`}>
          <input
            id={`${id}-zip`}
            className={`input input--mono ${size === "lg" ? "input--xl" : ""}`}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="e.g. 21620"
            maxLength={5}
            value={zip}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-msg`}
            onChange={(e) => {
              setZip(e.target.value.replace(/\D/g, "").slice(0, 5));
              if (result) {
                setResult(null);
                onResult?.(null);
              }
            }}
          />
          <button
            type="submit"
            className={`btn btn--primary ${size === "lg" ? "btn--lg" : ""}`}
            aria-busy={busy || undefined}
            disabled={busy}
          >
            {busy ? "Checking" : "Check coverage"}
            {!busy ? <Icon name="arrow" className="arrow" /> : null}
          </button>
        </div>
        <div id={`${id}-msg`} aria-live="polite" className={styles.msg}>
          {busy ? (
            <p className={styles.scanning}>
              <SignalBars scanning /> Scanning the network near <span className="mono">{zip}</span>…
            </p>
          ) : error ? (
            <p className="field__error">{error}</p>
          ) : !result ? (
            <p className="field__hint">
              No ZIP handy?{" "}
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => {
                  setZip(DEMO_INPUTS.zip);
                  run(DEMO_INPUTS.zip);
                }}
              >
                Try {DEMO_INPUTS.zip}
              </button>
            </p>
          ) : null}
        </div>
      </form>

      {showResult && result?.ok ? (
        <div className={`${styles.result} rise`} aria-live="polite">
          <div className={styles.resultHead}>
            <span className="eyebrow">
              ZIP {result.zip} · {result.stateName}
            </span>
            <span className="badge badge--ok">
              <span className="dot" /> Covered
            </span>
          </div>
          <div className={styles.tierRow}>
            <p className={styles.tier}>{TIER_LABEL[result.tier]}</p>
            <div className={styles.barsBox}>
              <SignalBars value={result.bars} label={`Estimated indoor signal ${result.bars} of 5`} />
              <span className="eyebrow">Indoor est.</span>
            </div>
          </div>
          <p className="small muted">{TIER_DETAIL[result.tier]}</p>
          {next ? (
            <div className={styles.next}>
              <Link href="/plans" className="btn btn--solid btn--sm">
                See plans <Icon name="arrow" className="arrow" size={16} />
              </Link>
              <Link href="/bring-your-phone" className="link small">
                Check my phone
              </Link>
            </div>
          ) : null}
          <p className={styles.fine}>Sample estimate for the preview build. Maps are estimates; indoor signal varies.</p>
        </div>
      ) : null}
    </div>
  );
}
