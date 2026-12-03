"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { linePrice, MULTI_LINE, phoneById, planById } from "@/lib/data";
import { money, normalizeAgentId, useStore } from "@/lib/store";
import { formatPhone } from "@/lib/validate";
import { DeviceSwatch } from "./DeviceSwatch";
import styles from "./OrderSummary.module.css";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Receipt-style order summary for checkout. Totals come straight from the store. */
export function OrderSummary({ id = "order-summary" }: { id?: string }) {
  const { cart, totals } = useStore();
  const n = cart.length;
  const toDiscount = MULTI_LINE.minLines - n;

  return (
    <section id={id} className={styles.summary} aria-labelledby={`${id}-title`}>
      <div className={styles.head}>
        <h2 id={`${id}-title`} className={styles.title}>
          Order summary
        </h2>
        <span className={styles.count}>
          {n} {n === 1 ? "line" : "lines"}
        </span>
      </div>

      <ul role="list" className={styles.lines}>
        {cart.map((l, i) => {
          const plan = planById(l.planId);
          const phone = l.device.kind === "phone" ? phoneById(l.device.phoneId) : undefined;
          const hex =
            l.device.kind === "phone" && phone
              ? (phone.colors.find((c) => c.name === (l.device as { color: string }).color)?.hex ?? phone.colors[0].hex)
              : undefined;
          return (
            <li key={l.id} className={styles.line}>
              <div className={styles.lineTop}>
                <span className={styles.lineNo}>{pad2(i + 1)}</span>
                <span className={styles.lineName}>{plan?.name ?? "Plan"}</span>
                <span className={styles.amount}>
                  {plan ? money(linePrice(plan, n)) : "—"}
                  <span className={styles.unit}>/mo</span>
                </span>
              </div>
              <div className={styles.lineSub}>
                {phone && l.device.kind === "phone" ? (
                  <>
                    <span className={styles.device}>
                      <span className={styles.thumb} aria-hidden="true">
                        <DeviceSwatch brand={phone.brand} hex={hex ?? phone.colors[0].hex} />
                      </span>
                      <span>
                        {phone.model} · {l.device.color} · {l.device.storage}
                      </span>
                    </span>
                    <span className={styles.amount}>{money(phone.price)}</span>
                  </>
                ) : (
                  <>
                    <span className={styles.device}>Your phone</span>
                    <span className={styles.muted}>$0</span>
                  </>
                )}
              </div>
              <p className={styles.meta}>
                {l.sim === "esim" ? "eSIM" : "Physical SIM"} ·{" "}
                {l.number.kind === "port"
                  ? l.number.phone
                    ? `Transfer ${formatPhone(l.number.phone)}`
                    : "Transfer a number"
                  : l.number.areaCode
                    ? `New number, ${l.number.areaCode}`
                    : "New number"}
              </p>
            </li>
          );
        })}
      </ul>

      <dl className={styles.totals}>
        <div>
          <dt>Plans</dt>
          <dd>{money(totals.monthly + totals.discount)}/mo</dd>
        </div>
        {totals.discount > 0 ? (
          <div>
            <dt>Multi-line discount</dt>
            <dd className={styles.saving}>−{money(totals.discount)}/mo</dd>
          </div>
        ) : null}
        <div className={styles.strong}>
          <dt>Monthly total</dt>
          <dd>{money(totals.monthly)}/mo</dd>
        </div>
        <div>
          <dt>Devices</dt>
          <dd>{money(totals.devices)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd>{totals.shipping === 0 ? "$0 · Free" : money(totals.shipping)}</dd>
        </div>
      </dl>

      {toDiscount > 0 && n > 0 ? (
        <p className={styles.nudge}>
          Add {toDiscount} more {toDiscount === 1 ? "line" : "lines"} and every line is{" "}
          {money(MULTI_LINE.discountPerLine)} a month cheaper.
        </p>
      ) : null}

      <div className={styles.perf} aria-hidden="true" />

      <div className={styles.due}>
        <span className={styles.dueLabel}>Due today</span>
        <span className={styles.dueAmount}>
          <span className={styles.dollar}>$</span>
          <span className="num">{money(totals.dueToday).slice(1)}</span>
        </span>
      </div>
      <p className={styles.dueNote}>First month of service plus any devices. Taxes and fees may apply.</p>

      <AgentField />
    </section>
  );
}

function AgentField() {
  const uid = useId();
  const { agentId, setAgentId } = useStore();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<"input" | "remove" | null>(null);

  useEffect(() => {
    if (focusNext.current === "input") inputRef.current?.focus();
    if (focusNext.current === "remove") removeRef.current?.focus();
    focusNext.current = null;
  }, [agentId]);

  function apply(e: FormEvent) {
    e.preventDefault();
    const id = normalizeAgentId(value);
    if (!id) {
      setError("Enter the ID your agent gave you: letters, numbers and dashes.");
      inputRef.current?.focus();
      return;
    }
    setError(null);
    focusNext.current = "remove";
    setAgentId(id);
  }

  return (
    <div className={styles.agent} aria-live="polite">
      {agentId ? (
        <div className={styles.credited}>
          <span className="dot" aria-hidden="true" />
          <p>
            Credited to agent <b className="mono">{agentId}</b>
          </p>
          <button
            ref={removeRef}
            type="button"
            className={styles.textBtn}
            onClick={() => {
              setValue(agentId);
              focusNext.current = "input";
              setAgentId(null);
            }}
          >
            Remove<span className="sr-only"> agent {agentId}</span>
          </button>
        </div>
      ) : (
        <form className="field" onSubmit={apply} noValidate>
          <label htmlFor={`${uid}-agent`} className="field__label">
            Agent ID (optional)
          </label>
          <div className={`inline-form ${styles.agentRow}`}>
            <input
              ref={inputRef}
              id={`${uid}-agent`}
              className="input input--mono"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. PM-7K3Q"
              value={value}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${uid}-agent-hint${error ? ` ${uid}-agent-err` : ""}`}
              onChange={(e) => {
                setValue(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
            />
            <button type="submit" className="btn btn--quiet">
              Apply
            </button>
          </div>
          {error ? (
            <p id={`${uid}-agent-err`} className="field__error">
              {error}
            </p>
          ) : null}
          <p id={`${uid}-agent-hint`} className="field__hint">
            If someone helped you or referred you, enter their ID.
          </p>
        </form>
      )}
    </div>
  );
}
