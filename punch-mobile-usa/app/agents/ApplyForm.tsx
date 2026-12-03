"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Field, fieldAria, focusFirstInvalid } from "@/components/programs/Field";
import { US_STATES, regionName } from "@/components/programs/states";
import { useStore } from "@/lib/store";
import { digits, formatPhone, isEmail, isPhone, makeId } from "@/lib/validate";
import styles from "./agents.module.css";

const CHANNELS = [
  { id: "retail", label: "Retail store or counter" },
  { id: "rep", label: "In person, as an independent rep" },
  { id: "events", label: "Community events" },
  { id: "online", label: "Online or social media" },
];

type Values = {
  name: string;
  email: string;
  phone: string;
  business: string;
  state: string;
  channels: string[];
  agree: boolean;
};

type Errors = Partial<Record<"name" | "email" | "phone" | "state" | "channels" | "agree", string>>;

const EMPTY: Values = { name: "", email: "", phone: "", business: "", state: "", channels: [], agree: false };

function validate(v: Values): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Enter your full name.";
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (!isEmail(v.email)) e.email = "That email address doesn’t look right.";
  if (!digits(v.phone)) e.phone = "Enter a phone number we can reach you on.";
  else if (!isPhone(v.phone)) e.phone = "Enter all 10 digits, area code first.";
  if (!v.state) e.state = "Choose the state you sell in.";
  if (!v.channels.length) e.channels = "Pick at least one way you sell.";
  if (!v.agree) e.agree = "You need to agree to the program terms to apply.";
  return e;
}

type Done = { agentId: string; ref: string; name: string; state: string };

export function ApplyForm() {
  const router = useRouter();
  const { submitApplication, agentSignIn } = useStore();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const [v, setV] = useState<Values>(EMPTY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const errors = tried ? validate(v) : {};

  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  function toggleChannel(id: string, on: boolean) {
    setV((p) => ({ ...p, channels: on ? [...p.channels, id] : p.channels.filter((c) => c !== id) }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    if (Object.keys(validate(v)).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      // makeId gives PM-XXXX-XXXX; an Agent ID is the short PM-XXXX form.
      const agentId = makeId("PM").slice(0, 7);
      const app = submitApplication({
        name: v.name.trim(),
        email: v.email.trim(),
        phone: digits(v.phone),
        business: v.business.trim() || undefined,
        state: v.state,
        channels: v.channels,
        agentId,
      });
      setDone({ agentId, ref: app.id, name: v.name.trim(), state: v.state });
      setBusy(false);
    }, 900);
  }

  function openPortal() {
    if (!done) return;
    setOpening(true);
    agentSignIn(done.agentId, done.name);
    router.push("/agents/portal");
  }

  function reset() {
    setV(EMPTY);
    setTried(false);
    setDone(null);
    window.requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("input")?.focus());
  }

  if (done) {
    const first = done.name.split(/\s+/)[0];
    return (
      <div className={`panel rise ${styles.done}`} aria-live="polite">
        <div className={styles.doneTop}>
          <span className="badge badge--ok">
            <span className="dot" /> Application received
          </span>
          <span className="eyebrow mono">Ref {done.ref}</span>
        </div>
        <h3 ref={doneRef} tabIndex={-1} className={`h3 ${styles.doneHead}`}>
          Thanks, {first}. Here’s your demo Agent ID.
        </h3>
        <p className={styles.agentId}>{done.agentId}</p>
        <dl className={`kv ${styles.doneKv}`}>
          <dt>Your link</dt>
          <dd className="mono">/plans?agent={done.agentId}</dd>
          <dt>At checkout</dt>
          <dd>
            Customers type <span className="mono">{done.agentId}</span>
          </dd>
          <dt>Selling in</dt>
          <dd>{regionName(done.state)}</dd>
        </dl>
        <p className="small muted">
          In the live program your Agent ID arrives after approval, with the commission schedule. In this preview it’s
          issued straight away so you can try the portal.
        </p>
        <div className={styles.doneActions}>
          <button
            type="button"
            className={`btn btn--primary btn--lg ${styles.fitBtn}`}
            onClick={openPortal}
            disabled={opening}
            aria-busy={opening || undefined}
          >
            Open the portal as {done.agentId}
            {!opening ? <Icon name="arrow" className="arrow" /> : null}
          </button>
          <button type="button" className="btn btn--quiet" onClick={reset} disabled={opening}>
            Start a new application
          </button>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} className={`panel ${styles.form}`} noValidate onSubmit={submit} aria-labelledby="apply-h">
      <div className="form-row">
        <Field id="ap-name" label="Full name" error={errors.name}>
          <input
            {...fieldAria("ap-name", errors.name)}
            className="input"
            autoComplete="name"
            value={v.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field id="ap-email" label="Email" error={errors.email}>
          <input
            {...fieldAria("ap-email", errors.email)}
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            value={v.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </Field>
      </div>

      <div className="form-row">
        <Field id="ap-phone" label="Phone" error={errors.phone}>
          <input
            {...fieldAria("ap-phone", errors.phone)}
            className="input input--mono"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(555) 555-0100"
            value={v.phone}
            onChange={(e) => set("phone", formatPhone(e.target.value))}
          />
        </Field>
        <Field id="ap-business" label="Business name" optional>
          <input
            {...fieldAria("ap-business")}
            className="input"
            autoComplete="organization"
            value={v.business}
            onChange={(e) => set("business", e.target.value)}
          />
        </Field>
      </div>

      <Field id="ap-state" label="State you sell in" error={errors.state}>
        <select
          {...fieldAria("ap-state", errors.state)}
          className="select"
          value={v.state}
          onChange={(e) => set("state", e.target.value)}
        >
          <option value="">Choose a state</option>
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className={styles.group} aria-describedby={`ap-ch-hint${errors.channels ? " ap-ch-err" : ""}`}>
        <legend className="field__label">How do you sell?</legend>
        <p id="ap-ch-hint" className="field__hint">
          Pick all that apply.
        </p>
        <div className={styles.checks}>
          {CHANNELS.map((c) => (
            <label key={c.id} className={`check ${styles.checkBox}`}>
              <input
                type="checkbox"
                name="channels"
                value={c.id}
                checked={v.channels.includes(c.id)}
                aria-invalid={errors.channels ? true : undefined}
                onChange={(e) => toggleChannel(c.id, e.target.checked)}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
        {errors.channels ? (
          <p id="ap-ch-err" className="field__error">
            {errors.channels}
          </p>
        ) : null}
      </fieldset>

      <hr className="rule" />

      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            checked={v.agree}
            aria-invalid={errors.agree ? true : undefined}
            aria-describedby={`ap-agree-hint${errors.agree ? " ap-agree-err" : ""}`}
            onChange={(e) => set("agree", e.target.checked)}
          />
          <span>I agree to the Punch agent program terms, and to be contacted about this application.</span>
        </label>
        <p id="ap-agree-hint" className={`field__hint ${styles.indent}`}>
          The full agent agreement and commission schedule are shared with you on approval.
        </p>
        {errors.agree ? (
          <p id="ap-agree-err" className={`field__error ${styles.indent}`}>
            {errors.agree}
          </p>
        ) : null}
      </div>

      <div className={styles.submitRow}>
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy} aria-busy={busy || undefined}>
          {busy ? "Submitting" : "Submit application"}
          {!busy ? <Icon name="arrow" className="arrow" /> : null}
        </button>
        <p className="notice">Preview: your application is saved in this browser only, and a demo Agent ID is issued straight away.</p>
      </div>
    </form>
  );
}
