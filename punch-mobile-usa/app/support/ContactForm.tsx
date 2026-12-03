"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Field, fieldAria, focusFirstInvalid } from "@/components/programs/Field";
import { digits, formatPhone, isEmail, isPhone, makeId } from "@/lib/validate";
import styles from "./support.module.css";

const STORAGE_KEY = "punch:support-messages";
const MAX = 1000;

const TOPICS = [
  "Plans & pricing",
  "Switching & keeping my number",
  "Phones & compatibility",
  "Activation",
  "Refill & billing",
  "My account",
  "Lifeline",
  "Agent program",
  "Something else",
];

type Values = { name: string; contact: string; topic: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;
type Saved = Values & { id: string; createdAt: string };

const EMPTY: Values = { name: "", contact: "", topic: "", message: "" };

function validate(v: Values): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Enter your name.";
  const c = v.contact.trim();
  if (!c) e.contact = "Enter an email address or phone number.";
  else if (c.includes("@") ? !isEmail(c) : !isPhone(c)) {
    e.contact = c.includes("@")
      ? "That email address doesn’t look right."
      : "Enter an email address, or a 10-digit phone number.";
  }
  if (!v.topic) e.topic = "Choose a topic.";
  if (v.message.trim().length < 10) e.message = "Add a little more detail — at least 10 characters.";
  return e;
}

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const [v, setV] = useState<Values>(EMPTY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const errors = tried ? validate(v) : {};

  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));

  useEffect(() => {
    if (saved) doneRef.current?.focus();
  }, [saved]);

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
      const contact = v.contact.includes("@") ? v.contact.trim() : formatPhone(v.contact);
      const rec: Saved = {
        name: v.name.trim(),
        contact,
        topic: v.topic,
        message: v.message.trim(),
        id: makeId("SR"),
        createdAt: new Date().toISOString(),
      };
      try {
        const prev = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as Saved[];
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([rec, ...(Array.isArray(prev) ? prev : [])]));
      } catch {
        /* storage blocked — still show the confirmation for this visit */
      }
      setSaved(rec);
      setBusy(false);
    }, 900);
  }

  function reset() {
    setV(EMPTY);
    setTried(false);
    setSaved(null);
    window.requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("input")?.focus());
  }

  if (saved) {
    return (
      <div className={`panel rise ${styles.done}`}>
        <div className={styles.doneTop}>
          <span className="badge badge--ok">
            <span className="dot" /> Saved
          </span>
          <span className="eyebrow mono">Ref {saved.id}</span>
        </div>
        <h3 ref={doneRef} tabIndex={-1} className={`h3 ${styles.doneHead}`}>
          Message saved — not sent.
        </h3>
        <p className="muted">
          This is a preview build, so your message was saved in this browser only. Nobody has received it.
        </p>
        <dl className="kv">
          <dt>Name</dt>
          <dd>{saved.name}</dd>
          <dt>Reply to</dt>
          <dd className={styles.breakAll}>{saved.contact}</dd>
          <dt>Topic</dt>
          <dd>{saved.topic}</dd>
        </dl>
        <blockquote className={styles.quote}>{saved.message}</blockquote>
        <div>
          <button type="button" className="btn btn--quiet" onClick={reset}>
            Write another message
          </button>
        </div>
      </div>
    );
  }

  const looksLikePhone = v.contact.trim() !== "" && !v.contact.includes("@") && /^[\d\s().+-]+$/.test(v.contact);

  return (
    <form ref={formRef} className={`panel ${styles.form}`} noValidate onSubmit={submit} aria-labelledby="contact-h">
      <div className="form-row">
        <Field id="ct-name" label="Name" error={errors.name}>
          <input
            {...fieldAria("ct-name", errors.name)}
            className="input"
            autoComplete="name"
            value={v.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field id="ct-contact" label="Email or phone" error={errors.contact}>
          <input
            {...fieldAria("ct-contact", errors.contact)}
            className={`input ${looksLikePhone ? "input--mono" : ""}`}
            autoComplete="email"
            spellCheck={false}
            value={v.contact}
            onChange={(e) => set("contact", e.target.value)}
            onBlur={() => {
              if (looksLikePhone && digits(v.contact).length === 10) set("contact", formatPhone(v.contact));
            }}
          />
        </Field>
      </div>

      <Field id="ct-topic" label="Topic" error={errors.topic}>
        <select
          {...fieldAria("ct-topic", errors.topic)}
          className="select"
          value={v.topic}
          onChange={(e) => set("topic", e.target.value)}
        >
          <option value="">Choose a topic</option>
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="ct-message"
        label="Message"
        error={errors.message}
        hint="Include your Punch number if it’s about a line. Never send your PIN or card details."
        aside={
          <span className="mono" aria-hidden="true">
            {v.message.length}/{MAX}
          </span>
        }
      >
        <textarea
          {...fieldAria(
            "ct-message",
            errors.message,
            "Include your Punch number if it’s about a line. Never send your PIN or card details.",
          )}
          className="textarea"
          rows={5}
          maxLength={MAX}
          value={v.message}
          onChange={(e) => set("message", e.target.value)}
        />
      </Field>

      <div className={styles.submitRow}>
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy} aria-busy={busy || undefined}>
          {busy ? "Saving" : "Send message"}
          {!busy ? <Icon name="send" size={18} /> : null}
        </button>
        <p className="field__hint">Preview: messages are saved in this browser and not sent.</p>
      </div>
    </form>
  );
}
