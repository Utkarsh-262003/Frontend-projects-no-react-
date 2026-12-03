"use client";

import { checkCard, DEMO_INPUTS, digits, expiryValid, formatCard, formatExpiry, luhn } from "@/lib/validate";
import { Field, fieldProps, TextButton } from "./fields";
import s from "./SelfService.module.css";

export type CardInput = { number: string; expiry: string; cvc: string };
export type CardErrors = Partial<Record<keyof CardInput, string>>;

export const EMPTY_CARD: CardInput = { number: "", expiry: "", cvc: "" };
export const TEST_CARD: CardInput = { number: DEMO_INPUTS.card, expiry: "12 / 30", cvc: "123" };
export const CARD_FIELDS: (keyof CardInput)[] = ["number", "expiry", "cvc"];

/** Per-field messages, so each input gets its own inline error. */
export function validateCard(c: CardInput): CardErrors {
  const e: CardErrors = {};
  const n = digits(c.number);
  if (n.length < 15 || !luhn(n)) e.number = "That card number doesn’t look right.";
  if (!expiryValid(c.expiry)) {
    e.expiry = digits(c.expiry).length < 4 ? "Enter the expiry as MM / YY." : "Check the expiry date.";
  }
  if (!/^\d{3,4}$/.test(c.cvc)) e.cvc = "Enter the 3 or 4 digit code.";
  const overall = checkCard(c.number, c.expiry, c.cvc);
  if (!overall.ok && !e.number && !e.expiry && !e.cvc) e.number = overall.message;
  return e;
}

export function cardBrand(raw: string): string {
  const d = digits(raw);
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^6(011|5)/.test(d)) return "Discover";
  return "Card";
}

/** Card number, expiry and CVC with a test-card helper. Nothing is sent anywhere. */
export function CardFields({
  idPrefix,
  value,
  errors,
  onChange,
  disabled,
}: {
  idPrefix: string;
  value: CardInput;
  errors: CardErrors;
  /** Called with the next value and the field that changed (so the parent can clear its error). */
  onChange: (next: CardInput, changed: (keyof CardInput)[]) => void;
  disabled?: boolean;
}) {
  const id = (k: keyof CardInput) => `${idPrefix}-card-${k}`;
  const brand = digits(value.number).length >= 2 ? cardBrand(value.number) : null;

  return (
    <fieldset className={s.cardSet} disabled={disabled}>
      <legend className="sr-only">Payment card</legend>
      <div className={s.cardHead}>
        <span className="eyebrow">Payment card</span>
        <TextButton onClick={() => onChange(TEST_CARD, CARD_FIELDS)} disabled={disabled}>
          Use test card
        </TextButton>
      </div>

      <div className={s.cardGrid}>
        <Field id={id("number")} label="Card number" error={errors.number}>
          <div className={s.tagWrap}>
            <input
              {...fieldProps(id("number"), errors.number)}
              className={`input input--mono ${s.tagged}`}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              value={value.number}
              onChange={(e) => onChange({ ...value, number: formatCard(e.target.value) }, ["number"])}
            />
            {brand ? (
              <span className={s.tag} aria-hidden="true">
                {brand}
              </span>
            ) : null}
          </div>
        </Field>

        <div className={s.cardPair}>
          <Field id={id("expiry")} label="Expiry" error={errors.expiry}>
            <input
              {...fieldProps(id("expiry"), errors.expiry)}
              className="input input--mono"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              value={value.expiry}
              onChange={(e) => onChange({ ...value, expiry: formatExpiry(e.target.value) }, ["expiry"])}
            />
          </Field>
          <Field id={id("cvc")} label="Security code" error={errors.cvc}>
            <input
              {...fieldProps(id("cvc"), errors.cvc)}
              className="input input--mono"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="CVC"
              value={value.cvc}
              onChange={(e) => onChange({ ...value, cvc: digits(e.target.value).slice(0, 4) }, ["cvc"])}
            />
          </Field>
        </div>
      </div>

      <p className={`notice ${s.cardNotice}`}>
        <span>
          <strong>Preview</strong> — no card is charged and nothing leaves this browser.
        </span>
      </p>
    </fieldset>
  );
}
