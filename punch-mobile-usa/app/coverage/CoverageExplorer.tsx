"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { SignalBars } from "@/components/SignalBars";
import { UsMap } from "@/components/UsMap";
import { DEMO_INPUTS } from "@/lib/validate";
import { estimateCoverage, TIER_DETAIL, TIER_LABEL, type CoverageResult, type Tier } from "@/lib/zip";
import s from "./coverage.module.css";

type Hit = Extract<CoverageResult, { ok: true }>;

const TIERS: Tier[] = ["5g-plus", "5g", "lte"];

/** Sample ZIPs that land on different tiers, so the map has something to show in a demo. */
const TRY = [DEMO_INPUTS.zip, "10001", "73301", "80202", "98101"];

const MAX_RECENT = 5;

/**
 * ZIP → coverage estimate driving the dot map. Each check clears the map first so
 * the state lights up again even when the new ZIP is in the same state.
 */
export function CoverageExplorer() {
  const id = useId();
  const inputId = `${id}-zip`;
  const [zip, setZip] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Hit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<Hit[]>([]);
  const timer = useRef<number | undefined>(undefined);

  const run = useCallback((value: string) => {
    window.clearTimeout(timer.current);
    const r = estimateCoverage(value);
    setResult(null);
    if (!r.ok) {
      setBusy(false);
      setError(r.error);
      return;
    }
    setError(null);
    setZip(r.zip);
    setBusy(true);
    // Simulated lookup latency so a result reads as a check, not a toggle.
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setResult(r);
      setRecent((prev) => [r, ...prev.filter((p) => p.zip !== r.zip)].slice(0, MAX_RECENT));
    }, 550);
  }, []);

  // Deep link: /coverage?zip=21620 runs the check on arrival.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("zip");
    if (fromUrl) {
      setZip(fromUrl.replace(/\D/g, "").slice(0, 5));
      run(fromUrl);
    }
    return () => window.clearTimeout(timer.current);
  }, [run]);

  function submit(e: FormEvent) {
    e.preventDefault();
    run(zip);
  }

  const caption = result
    ? `${result.stateName} · ${TIER_LABEL[result.tier]} · estimate`
    : busy
      ? `Checking ${zip}…`
      : "Enter a ZIP to light up its state";

  const announce = result
    ? `ZIP ${result.zip}, ${result.stateName}: ${TIER_LABEL[result.tier]}. Estimated indoor signal ${result.bars} of 5 bars.`
    : "";

  return (
    <section className={`on-ink ${s.band}`} aria-labelledby={`${id}-title`}>
      <div className={`wrap ${s.grid}`}>
        <form className={s.form} onSubmit={submit} noValidate>
          <h2 id={`${id}-title`} className="eyebrow">
            Coverage check
          </h2>
          <label htmlFor={inputId} className={`field__label ${s.zipLabel}`}>
            ZIP code
          </label>
          <div className="inline-form">
            <input
              id={inputId}
              className="input input--mono input--xl"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="e.g. 21620"
              maxLength={5}
              value={zip}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-err` : `${id}-hint`}
              onChange={(e) => {
                setZip(e.target.value.replace(/\D/g, "").slice(0, 5));
                if (error) setError(null);
              }}
            />
            <button type="submit" className="btn btn--primary btn--lg" aria-busy={busy || undefined} disabled={busy}>
              {busy ? "Checking" : "Check"}
              {!busy ? <Icon name="arrow" className="arrow" /> : null}
            </button>
          </div>
          <div className={s.msg}>
            {error ? (
              <p id={`${id}-err`} className="field__error" role="alert">
                {error}
              </p>
            ) : (
              <p id={`${id}-hint`} className="field__hint">
                Five digits. We look up the state from the ZIP and estimate the network there.
              </p>
            )}
          </div>
          <div className={s.tries}>
            <span className="eyebrow" id={`${id}-try`}>
              Try
            </span>
            <ul role="list" aria-labelledby={`${id}-try`}>
              {TRY.map((z) => (
                <li key={z}>
                  <button type="button" className={s.try} onClick={() => run(z)} disabled={busy}>
                    {z}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </form>

        <div className={s.mapCol}>
          <div className={s.mapBar}>
            <span className="eyebrow">Estimated coverage</span>
            <ul role="list" className={s.legend} aria-label="Map legend">
              {TIERS.map((t) => (
                <li key={t} data-active={result?.tier === t || undefined}>
                  <i className={s.swatch} data-tier={t} aria-hidden="true" />
                  {TIER_LABEL[t]}
                </li>
              ))}
              <li>
                <i className={s.swatch} data-tier="none" aria-hidden="true" />
                Not checked
              </li>
            </ul>
          </div>
          <div className={s.mapFrame}>
            <UsMap state={result?.state ?? null} tier={result?.tier ?? null} caption={caption} />
          </div>
        </div>

        <section className={s.readout} aria-labelledby={`${id}-result`} aria-busy={busy || undefined}>
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
          <div className={s.readHead}>
            <h3 id={`${id}-result`} className="eyebrow">
              Result
            </h3>
            {result ? (
              <span className="badge badge--ok">
                <span className="dot" /> Covered
              </span>
            ) : null}
          </div>
          <p className={s.tier} data-state={result ? "hit" : busy ? "busy" : "idle"}>
            <i className={s.swatch} data-tier={result?.tier ?? "none"} aria-hidden="true" />
            {result ? TIER_LABEL[result.tier] : busy ? "Checking…" : "—"}
          </p>
          <dl className={s.specs}>
            <div>
              <dt>ZIP</dt>
              <dd className="mono">{result?.zip ?? "—"}</dd>
            </div>
            <div>
              <dt>State</dt>
              <dd>{result?.stateName ?? "—"}</dd>
            </div>
            <div>
              <dt>Indoor est.</dt>
              <dd className={s.barsCell}>
                <SignalBars
                  value={result?.bars ?? 0}
                  label={result ? `Estimated indoor signal ${result.bars} of 5` : "No estimate yet"}
                />
                <span className="mono">{result ? `${result.bars}/5` : ""}</span>
              </dd>
            </div>
          </dl>
          <p className={`small muted ${s.detail}`}>
            {result
              ? TIER_DETAIL[result.tier]
              : "Enter a ZIP to see the network tier we estimate there and how indoor signal is likely to hold up."}
          </p>
        </section>

        <section className={s.recent} aria-labelledby={`${id}-recent`}>
          <div className={s.readHead}>
            <h3 id={`${id}-recent`} className="eyebrow">
              Recent checks
            </h3>
            {recent.length > 0 ? (
              <button type="button" className={s.clear} onClick={() => setRecent([])}>
                Clear
              </button>
            ) : null}
          </div>
          {recent.length === 0 ? (
            <p className={`small muted ${s.empty}`}>
              Your last {MAX_RECENT} ZIPs show here. Select one to light it up again.
            </p>
          ) : (
            <ol role="list" className={s.recentList}>
              {recent.map((r) => {
                const current = result?.zip === r.zip;
                return (
                  <li key={r.zip}>
                    <button
                      type="button"
                      className={s.recentBtn}
                      onClick={() => run(r.zip)}
                      disabled={busy}
                      aria-current={current ? "true" : undefined}
                    >
                      <span className={s.recentZip}>{r.zip}</span>
                      <span className={s.recentState}>{r.stateName}</span>
                      <span className={s.recentTier}>
                        <i className={s.swatch} data-tier={r.tier} aria-hidden="true" />
                        {TIER_LABEL[r.tier]}
                      </span>
                      <Icon name="refresh" size={16} className={s.recentIcon} />
                      <span className="sr-only">{current ? " (showing now)" : " — check again"}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </section>
  );
}
