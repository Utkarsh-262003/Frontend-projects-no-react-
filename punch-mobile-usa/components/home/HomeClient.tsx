"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { InView } from "@/components/InView";
import { PlanTicket } from "@/components/PlanTicket";
import { openAssistant } from "@/lib/assistant";
import { linePrice, MULTI_LINE, PLANS } from "@/lib/data";
import { normalizeAgentId, useStore } from "@/lib/store";
import styles from "./Home.module.css";

/** Plans with a live line-count selector. */
export function PlansPreview() {
  const [lines, setLines] = useState(1);
  const featured = PLANS.find((p) => p.featured) ?? PLANS[0];
  const total = linePrice(featured, lines) * lines;
  const saved = featured.price * lines - total;

  return (
    <>
      <div className={styles.plansHead}>
        <div>
          <p className="eyebrow">Plans · per line, per month</p>
          <h2 className="h1">
            Four plans.
            <br />
            Pick your punch.
          </h2>
        </div>
        <div className={styles.linePick}>
          <div className="seg" role="group" aria-label="Number of lines">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className="seg__btn"
                aria-pressed={lines === n}
                onClick={() => setLines(n)}
              >
                {n}
                <span className={styles.lineWord}> {n === 1 ? "line" : "lines"}</span>
              </button>
            ))}
          </div>
          <p className={`small muted ${styles.lineSummary}`} aria-live="polite">
            {lines} {lines === 1 ? "line" : "lines"} on {featured.name}:{" "}
            <b className="num">${total}/mo</b>
            {saved > 0 ? (
              <>
                {" "}
                · <span className="accent-text">${saved} saved</span>
              </>
            ) : (
              <> · {MULTI_LINE.minLines}+ lines save ${MULTI_LINE.discountPerLine} each</>
            )}
          </p>
        </div>
      </div>

      <InView className="tickets" threshold={0.2}>
        {PLANS.map((p) => (
          <PlanTicket key={p.id} plan={p} lines={lines} />
        ))}
      </InView>

      <div className={styles.plansFoot}>
        <p className="small muted">Taxes and fees may apply. Sample pricing for the preview build.</p>
        <Link href="/plans" className="link">
          Compare every detail <Icon name="arrow" size={16} />
        </Link>
      </div>
    </>
  );
}

/** Lets a customer attach the agent who is helping them, right from the home page. */
export function AgentCredit() {
  const id = useId();
  const { agentId, setAgentId, hydrated } = useStore();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = normalizeAgentId(value);
    if (clean.length < 3) {
      setError("Agent IDs are at least 3 letters or numbers.");
      return;
    }
    setError("");
    setAgentId(clean);
    setValue("");
  }

  if (hydrated && agentId) {
    return (
      <div className={styles.agentSet}>
        <p className="small">
          Orders from this browser are credited to agent <b className="mono accent-text">{agentId}</b>.
        </p>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => setAgentId(null)}>
          Remove
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={styles.agentForm}>
      <label htmlFor={`${id}-agent`} className="field__label">
        Being helped by an agent? Enter their ID
      </label>
      <div className="inline-form">
        <input
          id={`${id}-agent`}
          className="input input--mono"
          placeholder="e.g. PM-7K3Q"
          value={value}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
        />
        <button type="submit" className="btn btn--quiet" disabled={!value.trim()}>
          Apply ID
        </button>
      </div>
      {error ? (
        <p id={`${id}-err`} className="field__error">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export function AskButton({ question, children }: { question?: string; children: React.ReactNode }) {
  return (
    <button type="button" className="btn btn--solid" onClick={() => openAssistant(question)}>
      <Icon name="chat" /> {children}
    </button>
  );
}
