"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { checkImei, DEMO_INPUTS, formatImei, type ImeiResult } from "@/lib/validate";
import { Icon } from "./Icon";
import { SignalBars } from "./SignalBars";
import styles from "./Checker.module.css";

/** IMEI → compatibility verdict (Luhn-validated, verdict simulated). */
export function ImeiChecker({
  size = "lg",
  next = true,
  onResult,
}: {
  size?: "lg" | "md";
  next?: boolean;
  onResult?: (r: ImeiResult | null) => void;
}) {
  const id = useId();
  const { setByodImei } = useStore();
  const [imei, setImei] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImeiResult | null>(null);

  function run(value: string) {
    const r = checkImei(value);
    if (!r.ok) {
      setResult(r);
      onResult?.(r);
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setResult(r);
      onResult?.(r);
      if (r.compatible) setByodImei(r.imei);
    }, 700);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(imei);
  }

  const error = result && !result.ok ? result.error : null;

  return (
    <div className={styles.checker} data-size={size}>
      <form onSubmit={submit} noValidate>
        <label htmlFor={`${id}-imei`} className="field__label">
          IMEI number
        </label>
        <div className={`inline-form ${styles.row}`}>
          <input
            id={`${id}-imei`}
            className={`input input--mono ${size === "lg" ? "input--xl" : ""}`}
            inputMode="numeric"
            autoComplete="off"
            placeholder="15 digits"
            value={formatImei(imei)}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-msg`}
            onChange={(e) => {
              setImei(e.target.value.replace(/\D/g, "").slice(0, 15));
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
            {busy ? "Checking" : "Check my phone"}
            {!busy ? <Icon name="arrow" className="arrow" /> : null}
          </button>
        </div>
        <div id={`${id}-msg`} aria-live="polite" className={styles.msg}>
          {busy ? (
            <p className={styles.scanning}>
              <SignalBars scanning /> Checking this IMEI against the network…
            </p>
          ) : error ? (
            <p className="field__error">{error}</p>
          ) : !result ? (
            <p className="field__hint">
              Dial <span className="mono">*#06#</span> to see it, or{" "}
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => {
                  setImei(DEMO_INPUTS.imei);
                  run(DEMO_INPUTS.imei);
                }}
              >
                use a test IMEI
              </button>
            </p>
          ) : null}
        </div>
      </form>

      {result?.ok ? (
        <div className={`${styles.result} rise`} aria-live="polite">
          <div className={styles.resultHead}>
            <span className="eyebrow mono">IMEI {formatImei(result.imei)}</span>
            {result.compatible ? (
              <span className="badge badge--ok">
                <span className="dot" /> Compatible
              </span>
            ) : (
              <span className="badge badge--warn">
                <span className="dot" /> Needs unlock
              </span>
            )}
          </div>
          {result.compatible ? (
            <>
              <p className={styles.tier}>It works on Punch.</p>
              <ul role="list" className={styles.specs}>
                <li data-on={result.fiveG}>
                  <Icon name={result.fiveG ? "check" : "minus"} size={16} /> 5G {result.fiveG ? "ready" : "— uses 4G LTE"}
                </li>
                <li data-on="true">
                  <Icon name="check" size={16} /> HD Voice (VoLTE)
                </li>
                <li data-on={result.esim}>
                  <Icon name={result.esim ? "check" : "minus"} size={16} /> eSIM {result.esim ? "supported" : "— physical SIM"}
                </li>
              </ul>
              {next ? (
                <div className={styles.next}>
                  <Link href="/plans" className="btn btn--solid btn--sm">
                    Pick a plan for it <Icon name="arrow" className="arrow" size={16} />
                  </Link>
                  <Link href="/activate" className="link small">
                    I have a SIM already
                  </Link>
                </div>
              ) : null}
            </>
          ) : (
            <>
              <p className={styles.tier}>Not yet.</p>
              <p className="small muted">{result.reason}</p>
              {next ? (
                <div className={styles.next}>
                  <Link href="/phones" className="btn btn--solid btn--sm">
                    Shop phones <Icon name="arrow" className="arrow" size={16} />
                  </Link>
                </div>
              ) : null}
            </>
          )}
          <p className={styles.fine}>Sample result for the preview build. The checksum is real; the verdict is simulated.</p>
        </div>
      ) : null}
    </div>
  );
}
