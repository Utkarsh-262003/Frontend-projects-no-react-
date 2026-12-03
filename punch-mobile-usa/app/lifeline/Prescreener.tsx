"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { focusFirstInvalid } from "@/components/programs/Field";
import { US_STATES, US_TERRITORIES, regionName } from "@/components/programs/states";
import { LIFELINE, PLANS } from "@/lib/data";
import styles from "./lifeline.module.css";

const NV_URL = "https://nv.fcc.gov";

type Yn = "yes" | "no" | "";
type Income = "yes" | "no" | "unsure" | "";
type Answers = {
  state: string;
  tribal: Yn;
  programs: string[];
  none: boolean;
  income: Income;
  household: Yn;
};
type Errors = Partial<Record<"state" | "tribal" | "programs" | "income" | "household", string>>;

type Verdict =
  | { kind: "may"; via: "program" | "income" }
  | { kind: "no"; why: "household" | "income" }
  | { kind: "check" };

type VerdictKey = "may-program" | "may-income" | "no-household" | "no-income" | "check";

const BADGE: Record<VerdictKey, string> = {
  "may-program": "Program match",
  "may-income": "Income match",
  "no-household": "Household limit",
  "no-income": "No match",
  check: "Income to confirm",
};

const EMPTY: Answers = { state: "", tribal: "", programs: [], none: false, income: "", household: "" };

function validate(a: Answers): Errors {
  const e: Errors = {};
  if (!a.state) e.state = "Choose your state or territory.";
  if (!a.tribal) e.tribal = "Choose yes or no.";
  if (!a.programs.length && !a.none) e.programs = "Pick a program, or choose “None of these”.";
  if (a.none && !a.income) e.income = "Choose an answer about income.";
  if (!a.household) e.household = "Choose yes or no.";
  return e;
}

/** One benefit per household beats everything; then programs; then income. */
function verdictFor(a: Answers): Verdict {
  if (a.household === "yes") return { kind: "no", why: "household" };
  if (a.programs.length) return { kind: "may", via: "program" };
  if (a.income === "yes") return { kind: "may", via: "income" };
  if (a.income === "no") return { kind: "no", why: "income" };
  return { kind: "check" };
}

function Choices<T extends string>({
  name,
  value,
  options,
  invalid,
  onChange,
}: {
  name: string;
  value: T | "";
  options: { value: T; label: string; meta?: string }[];
  invalid: boolean;
  onChange: (v: T) => void;
}) {
  return (
    <div className={styles.choices} data-count={options.length}>
      {options.map((o) => (
        <label key={o.value} className="choice">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            aria-invalid={invalid || undefined}
            onChange={() => onChange(o.value)}
          />
          <span className="choice__title">{o.label}</span>
          {o.meta ? <span className="choice__meta">{o.meta}</span> : null}
        </label>
      ))}
    </div>
  );
}

function Question({
  no,
  id,
  legend,
  hint,
  error,
  children,
}: {
  no: number;
  id: string;
  legend: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  const described = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ");
  return (
    <div className={styles.q}>
      <fieldset className={styles.fs} aria-describedby={described || undefined}>
        <legend className={styles.qLegend}>
          <span className={styles.qNo} aria-hidden="true">
            {String(no).padStart(2, "0")}
          </span>
          <span>{legend}</span>
        </legend>
        <div className={styles.qBody}>
          {hint ? (
            <p id={`${id}-hint`} className="field__hint">
              {hint}
            </p>
          ) : null}
          {children}
          {error ? (
            <p id={`${id}-err`} className="field__error">
              {error}
            </p>
          ) : null}
        </div>
      </fieldset>
    </div>
  );
}

export function Prescreener() {
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const [a, setA] = useState<Answers>(EMPTY);
  const [tried, setTried] = useState(false);
  const [focusResult, setFocusResult] = useState(false);

  const errors = tried ? validate(a) : {};
  const complete = Object.keys(validate(a)).length === 0;
  const verdict = tried && complete ? verdictFor(a) : null;

  useEffect(() => {
    if (focusResult && verdict) {
      resultRef.current?.focus();
      setFocusResult(false);
    }
  }, [focusResult, verdict]);

  const programs = a.tribal === "yes" ? [...LIFELINE.programs, ...LIFELINE.tribalPrograms] : LIFELINE.programs;

  function setTribal(v: Yn) {
    setA((p) => ({
      ...p,
      tribal: v,
      // Tribal programs only count on Tribal lands — drop them if the answer changes.
      programs: v === "yes" ? p.programs : p.programs.filter((x) => !LIFELINE.tribalPrograms.includes(x)),
    }));
  }

  function toggleProgram(p: string, on: boolean) {
    setA((s) => ({
      ...s,
      none: false,
      income: "",
      programs: on ? [...s.programs, p] : s.programs.filter((x) => x !== p),
    }));
  }

  function toggleNone(on: boolean) {
    setA((s) => ({ ...s, none: on, programs: on ? [] : s.programs, income: on ? s.income : "" }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!complete) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setFocusResult(true);
  }

  function reset() {
    setA(EMPTY);
    setTried(false);
    window.requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("select")?.focus());
  }

  // Questions are numbered in the order they're shown; income only appears with "None of these".
  const order = ["state", "tribal", "programs", ...(a.none ? ["income"] : []), "household"];
  const n = (k: string) => order.indexOf(k) + 1;
  const answered = [
    !!a.state,
    !!a.tribal,
    a.programs.length > 0 || a.none,
    ...(a.none ? [!!a.income] : []),
    !!a.household,
  ].filter(Boolean).length;

  const tribal = a.tribal === "yes";
  const benefit = tribal ? LIFELINE.tribalBenefit : LIFELINE.benefit;
  const place = a.state ? regionName(a.state) : "";
  const fromPrice = Math.min(...PLANS.map((p) => p.price));
  const verdictKey: VerdictKey = verdict
    ? verdict.kind === "may"
      ? `may-${verdict.via}`
      : verdict.kind === "no"
        ? `no-${verdict.why}`
        : "check"
    : "check";

  return (
    <div className={styles.screenGrid}>
      <form ref={formRef} className={styles.questions} noValidate onSubmit={submit} aria-labelledby="check-h">
        <div className={styles.q}>
          <label htmlFor="ll-state" className={styles.qLegend}>
            <span className={styles.qNo} aria-hidden="true">
              {String(n("state")).padStart(2, "0")}
            </span>
            <span>Where do you live?</span>
          </label>
          <div className={styles.qBody}>
            <select
              id="ll-state"
              className="select"
              value={a.state}
              aria-invalid={errors.state ? true : undefined}
              aria-describedby={errors.state ? "ll-state-err" : undefined}
              onChange={(e) => setA((p) => ({ ...p, state: e.target.value }))}
            >
              <option value="">Choose a state or territory</option>
              <optgroup label="States">
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Territories">
                {US_TERRITORIES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            </select>
            {errors.state ? (
              <p id="ll-state-err" className="field__error">
                {errors.state}
              </p>
            ) : null}
          </div>
        </div>

        <Question
          no={n("tribal")}
          id="ll-tribal"
          legend="Do you live on Tribal lands?"
          hint="Federally recognized Tribal lands, such as reservations and Alaska Native regions."
          error={errors.tribal}
        >
          <Choices<"yes" | "no">
            name="ll-tribal"
            value={a.tribal}
            invalid={!!errors.tribal}
            onChange={setTribal}
            options={[
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ]}
          />
        </Question>

        <Question
          no={n("programs")}
          id="ll-programs"
          legend="Does anyone in your household take part in any of these?"
          hint={tribal ? "Pick all that apply. Tribal programs are included because you live on Tribal lands." : "Pick all that apply."}
          error={errors.programs}
        >
          <div className={styles.progChecks}>
            {programs.map((p) => (
              <label key={p} className={`check ${styles.progCheck}`}>
                <input
                  type="checkbox"
                  checked={a.programs.includes(p)}
                  aria-invalid={errors.programs ? true : undefined}
                  onChange={(e) => toggleProgram(p, e.target.checked)}
                />
                <span>{p}</span>
              </label>
            ))}
            <label className={`check ${styles.progCheck} ${styles.none}`}>
              <input
                type="checkbox"
                checked={a.none}
                aria-invalid={errors.programs ? true : undefined}
                onChange={(e) => toggleNone(e.target.checked)}
              />
              <span>None of these</span>
            </label>
          </div>
        </Question>

        {a.none ? (
          <Question
            no={n("income")}
            id="ll-income"
            legend="Is your household income at or below 135% of the Federal Poverty Guidelines?"
            hint="The limit depends on how many people live in your household."
            error={errors.income}
          >
            <Choices<"yes" | "no" | "unsure">
              name="ll-income"
              value={a.income}
              invalid={!!errors.income}
              onChange={(v) => setA((p) => ({ ...p, income: v }))}
              options={[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
                { value: "unsure", label: "Not sure" },
              ]}
            />
          </Question>
        ) : null}

        <Question
          no={n("household")}
          id="ll-household"
          legend="Does anyone in your household already get Lifeline?"
          hint="Your household is everyone you live with and share income and expenses with."
          error={errors.household}
        >
          <Choices<"yes" | "no">
            name="ll-household"
            value={a.household}
            invalid={!!errors.household}
            onChange={(v) => setA((p) => ({ ...p, household: v }))}
            options={[
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ]}
          />
        </Question>

        <div className={styles.submitRow}>
          <button type="submit" className="btn btn--primary btn--lg">
            See my result <Icon name="arrow" className="arrow" />
          </button>
          <p className="field__hint">Pre-screen only. Nothing is submitted or saved.</p>
        </div>
      </form>

      <div className={styles.resultCol}>
        <p className="sr-only" aria-live="polite">
          {verdict
            ? verdict.kind === "may"
              ? "Result: you may qualify."
              : verdict.kind === "no"
                ? "Result: you may not qualify."
                : "Result: check your income."
            : ""}
        </p>
        <div className={`panel ${styles.result}`} data-kind={verdict?.kind ?? "none"}>
          {!verdict ? (
            <>
              <p className="eyebrow">Your result</p>
              <p className={styles.waitTitle}>Answer the questions to see if you may qualify.</p>
              <div className={styles.progress}>
                <div className="meter" aria-hidden="true">
                  <span style={{ transform: `scaleX(${answered / order.length})` }} />
                </div>
                <p className="mono small">
                  {answered} of {order.length} answered
                </p>
              </div>
              <p className="small muted">
                This is a pre-screen, not an application. Only the FCC’s National Verifier can confirm eligibility.
              </p>
            </>
          ) : (
            <div className="rise" key={verdictKey}>
              <div className={styles.resultTop}>
                <p className="eyebrow">Your result{place ? ` · ${place}` : ""}</p>
                <span
                  className={`badge ${
                    verdict.kind === "may" ? "badge--ok" : verdict.kind === "no" ? "badge--bad" : "badge--warn"
                  }`}
                >
                  <span className="dot" /> {BADGE[verdictKey]}
                </span>
              </div>

              <h3 ref={resultRef} tabIndex={-1} className={styles.verdict}>
                {verdict.kind === "may"
                  ? "You may qualify."
                  : verdict.kind === "no"
                    ? "You may not qualify."
                    : "Check your income."}
              </h3>

              <p className={styles.reason}>
                {verdict.kind === "may" && verdict.via === "program" ? (
                  <>
                    {a.programs.length === 1
                      ? `You selected ${a.programs[0]}, one of the qualifying programs.`
                      : "You selected qualifying programs. Taking part in any one of them is a way to qualify."}
                  </>
                ) : verdict.kind === "may" ? (
                  <>Your household income is at or below 135% of the Federal Poverty Guidelines, which is one of the ways to qualify.</>
                ) : verdict.kind === "no" && verdict.why === "household" ? (
                  <>Lifeline allows one benefit per household, and someone in yours already gets it.</>
                ) : verdict.kind === "no" ? (
                  <>
                    Without a qualifying program, household income needs to be at or below 135% of the Federal Poverty
                    Guidelines.
                  </>
                ) : (
                  <>
                    You didn’t pick a program, so it comes down to income: at or below 135% of the Federal Poverty
                    Guidelines for your household size. The National Verifier explains the current limits.
                  </>
                )}
              </p>

              {verdict.kind !== "no" ? (
                <>
                  <p className={styles.benefitLine}>
                    <span className="eyebrow">Benefit if approved</span>
                    <span>
                      Up to <b className="mono">{benefit}</b>/mo{tribal ? " on qualifying Tribal lands" : ""}
                    </span>
                  </p>
                  <ol role="list" className={styles.next}>
                    <li>
                      <span className={styles.nextNo}>01</span>
                      <div>
                        <p className={styles.nextTitle}>Have your documents ready</p>
                        <ul className={styles.docs}>
                          {verdict.kind === "may" && verdict.via === "program" ? (
                            <li>Proof of program participation — a current benefit letter, card or statement</li>
                          ) : (
                            <li>Proof of income — for example a recent tax return, pay stubs or a benefits statement</li>
                          )}
                          <li>A government-issued ID</li>
                          <li>The last four digits of your Social Security number, or your Tribal ID number</li>
                        </ul>
                      </div>
                    </li>
                    <li>
                      <span className={styles.nextNo}>02</span>
                      <div>
                        <p className={styles.nextTitle}>Apply with the National Verifier</p>
                        <p className={styles.nextText}>
                          The FCC’s National Verifier confirms eligibility{place ? ` in ${place}` : ""}. Some states
                          handle applications differently; the site points you to the right place.
                        </p>
                        <a href={NV_URL} className="btn btn--solid btn--sm" target="_blank" rel="noopener noreferrer">
                          Go to nv.fcc.gov <Icon name="link" size={16} />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </div>
                    </li>
                    <li>
                      <span className={styles.nextNo}>03</span>
                      <div>
                        <p className={styles.nextTitle}>Choose your provider</p>
                        <p className={styles.nextText}>
                          Once you’re approved, pick a participating phone company. Where Punch offers Lifeline, your
                          benefit is applied to an eligible plan.
                        </p>
                      </div>
                    </li>
                  </ol>
                </>
              ) : (
                <div className={styles.noNext}>
                  <p className={styles.nextText}>
                    {verdict.why === "household"
                      ? "Only one Lifeline benefit is allowed per household."
                      : "If your household joins a qualifying program or your income changes, check again."}{" "}
                    Punch plans start at ${fromPrice} a month, with no contract and no credit check.
                  </p>
                  <Link href="/plans" className="btn btn--solid btn--sm">
                    Compare plans <Icon name="arrow" className="arrow" size={16} />
                  </Link>
                </div>
              )}

              <div className={styles.resultFoot}>
                <p className="small muted">Pre-screen only — nothing was submitted or saved.</p>
                <button type="button" className="btn btn--quiet btn--sm" onClick={reset}>
                  <Icon name="refresh" size={16} /> Start over
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
