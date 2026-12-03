"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Field } from "@/components/commerce/Field";
import { LineEditor, lineErrors } from "@/components/commerce/LineEditor";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import { Icon } from "@/components/Icon";
import { MULTI_LINE, PHONES, PLANS } from "@/lib/data";
import { money, useStore, type CartLine, type Customer } from "@/lib/store";
import {
  checkCard,
  DEMO_INPUTS,
  digits,
  expiryValid,
  formatCard,
  formatExpiry,
  formatPhone,
  isEmail,
  isPhone,
  isZip,
  luhn,
} from "@/lib/validate";
import { stateForZip } from "@/lib/zip";
import { US_STATES } from "./states";
import styles from "./checkout.module.css";

type Step = 1 | 2 | 3;

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Your lines" },
  { n: 2, label: "Contact & shipping" },
  { n: 3, label: "Payment" },
];

const EMPTY_CUSTOMER: Customer = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  zip: "",
};

type Pay = { number: string; expiry: string; cvc: string; name: string; terms: boolean };
const EMPTY_PAY: Pay = { number: "", expiry: "", cvc: "", name: "", terms: false };

type Errors<K extends string> = Partial<Record<K, string>>;
const none = (e: object) => Object.keys(e).length === 0;
const linesOk = (cart: CartLine[]) => cart.every((l) => none(lineErrors(l, cart)));

function customerErrors(c: Customer): Errors<keyof Customer> {
  const e: Errors<keyof Customer> = {};
  if (!c.firstName.trim()) e.firstName = "Enter your first name.";
  if (!c.lastName.trim()) e.lastName = "Enter your last name.";
  if (!c.email.trim()) e.email = "Enter your email.";
  else if (!isEmail(c.email)) e.email = "That email doesn’t look right.";
  if (!isPhone(c.phone)) e.phone = "Enter a 10-digit phone number.";
  if (!c.address.trim()) e.address = "Enter a street address.";
  if (!c.city.trim()) e.city = "Enter the city.";
  if (!c.state) e.state = "Choose a state.";
  if (!isZip(c.zip)) e.zip = "Enter a 5-digit ZIP code.";
  return e;
}

function payErrors(p: Pay): Errors<keyof Pay> {
  const e: Errors<keyof Pay> = {};
  const n = digits(p.number);
  if (!n) e.number = "Enter your card number.";
  else if (n.length < 15 || !luhn(n)) e.number = "That card number doesn’t look right.";
  if (!p.expiry) e.expiry = "Enter the expiry date.";
  else if (!expiryValid(p.expiry)) e.expiry = "Check the expiry date.";
  if (!/^\d{3,4}$/.test(p.cvc)) e.cvc = "Enter the 3 or 4 digit security code.";
  if (!p.name.trim()) e.name = "Enter the name on the card.";
  if (!p.terms) e.terms = "Accept the terms to place your order.";
  return e;
}

export function CheckoutFlow() {
  const uid = useId();
  const router = useRouter();
  const { cart, totals, hydrated, addLine, updateLine, removeLine, placeOrder } = useStore();

  const [step, setStep] = useState<Step>(1);
  const [reveal, setReveal] = useState<Record<Step, boolean>>({ 1: false, 2: false, 3: false });
  const [customer, setCustomer] = useState<Customer>(EMPTY_CUSTOMER);
  const [pay, setPay] = useState<Pay>(EMPTY_PAY);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [attempt, setAttempt] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [placedId, setPlacedId] = useState<string | null>(null);

  const flowRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const stepChanged = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Move focus to the new step’s heading — only on a real step change, never on first load.
  useEffect(() => {
    if (!stepChanged.current) return;
    stepChanged.current = false;
    flowRef.current?.scrollIntoView({ block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // After a failed attempt, put the cursor in the first field that needs fixing.
  useEffect(() => {
    if (!attempt) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);

  useEffect(() => {
    if (hydrated && cart.length === 0 && !placedId) setStep(1);
  }, [hydrated, cart.length, placedId]);

  function goTo(n: Step) {
    stepChanged.current = true;
    setStep(n);
  }

  function fail(n: Step) {
    setReveal((r) => ({ ...r, [n]: true }));
    setAttempt((a) => a + 1);
  }

  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));

  /* ── Placeholder / done / empty ──────────────────────── */
  if (!hydrated) {
    return (
      <div className={styles.skeleton} aria-busy="true">
        <span className="sr-only">Loading your cart…</span>
        <div className={styles.skelFlow}>
          <span />
          <span />
          <span />
        </div>
        <div className={styles.skelAside} />
      </div>
    );
  }

  if (placedId) {
    return (
      <div className={styles.placed} role="status">
        <span className={styles.placedMark} aria-hidden="true">
          <Icon name="check" size={28} />
        </span>
        <p className="h2">Order placed.</p>
        <p className="muted">Opening your confirmation…</p>
        <Link href={`/checkout/confirmation?order=${encodeURIComponent(placedId)}`} className="link">
          Open it now <Icon name="arrow" className="arrow" size={16} />
        </Link>
      </div>
    );
  }

  if (cart.length === 0) return <EmptyCart />;

  /* ── Derived ─────────────────────────────────────────── */
  const cErr = customerErrors(customer);
  const pErr = payErrors(pay);
  const showC = (k: keyof Customer) => (reveal[2] || touched[`c.${k}`] ? cErr[k] : undefined);
  const showP = (k: keyof Pay) => (reveal[3] || touched[`p.${k}`] ? pErr[k] : undefined);
  const ships = cart.some((l) => l.sim === "psim" || l.device.kind === "phone");
  const full = cart.length >= MULTI_LINE.maxLines;
  const toDiscount = MULTI_LINE.minLines - cart.length;

  function bindC(k: keyof Customer) {
    return {
      value: customer[k],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setCustomer((c) => ({ ...c, [k]: e.target.value })),
      onBlur: () => touch(`c.${k}`),
    };
  }

  function addAnother() {
    const line = addLine("hook");
    if (line && line.device.kind === "byod" && line.device.imei) {
      const imei = line.device.imei;
      // The store prefills the last checked IMEI; don’t put the same phone on two lines.
      if (cart.some((c) => c.device.kind === "byod" && c.device.imei === imei)) {
        updateLine(line.id, { device: { kind: "byod" } });
      }
    }
  }

  function remove(line: CartLine) {
    removeLine(line.id);
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (placing) return;
    if (step === 1) {
      if (!linesOk(cart)) return fail(1);
      return goTo(2);
    }
    if (step === 2) {
      if (!none(cErr)) return fail(2);
      return goTo(3);
    }
    if (!none(pErr) || !checkCard(pay.number, pay.expiry, pay.cvc).ok) return fail(3);
    // The cart can change in another tab; re-check the earlier steps before charging anything.
    if (!linesOk(cart)) {
      setReveal((r) => ({ ...r, 1: true }));
      return goTo(1);
    }
    if (!none(cErr)) {
      setReveal((r) => ({ ...r, 2: true }));
      return goTo(2);
    }
    setPlacing(true);
    timer.current = window.setTimeout(() => {
      const order = placeOrder({
        ...customer,
        firstName: customer.firstName.trim(),
        lastName: customer.lastName.trim(),
        email: customer.email.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
      });
      setPlacedId(order.id);
      router.push(`/checkout/confirmation?order=${encodeURIComponent(order.id)}`);
    }, 1200);
  }

  function fillTestCard() {
    setPay((p) => ({
      ...p,
      number: digits(DEMO_INPUTS.card),
      expiry: "1230",
      cvc: "123",
      name: p.name || `${customer.firstName} ${customer.lastName}`.trim(),
    }));
  }

  const current = STEPS[step - 1];

  return (
    <div className={styles.layout}>
      <div ref={flowRef} className={styles.flow}>
        <a href="#order-summary" className={styles.mobileTotal}>
          <span className={styles.mobileLabel}>Due today</span>
          <span className={styles.mobileAmount}>{money(totals.dueToday)}</span>
          <span className={styles.mobileMeta}>
            {cart.length} {cart.length === 1 ? "line" : "lines"} · {money(totals.monthly)}/mo
          </span>
          <span className={styles.mobileLink}>
            Summary <Icon name="arrow" size={14} className={styles.down} />
          </span>
        </a>

        <ol className={`steps ${styles.steps}`} aria-label="Checkout progress">
          {STEPS.map((s) => {
            const done = s.n < step;
            return (
              <li key={s.n} aria-current={s.n === step ? "step" : undefined} data-done={done ? "true" : undefined}>
                {done ? (
                  <button type="button" className={styles.stepBtn} onClick={() => goTo(s.n)} disabled={placing}>
                    {s.label}
                    <span className="sr-only"> — completed, edit</span>
                  </button>
                ) : (
                  s.label
                )}
              </li>
            );
          })}
        </ol>

        <form ref={formRef} onSubmit={submit} noValidate className={styles.form}>
          <div className={styles.stepHead}>
            <p className="eyebrow">
              Step {String(step).padStart(2, "0")} of {String(STEPS.length).padStart(2, "0")}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className={`h2 ${styles.stepTitle}`}>
              {current.label}.
            </h2>
          </div>

          {step === 1 ? (
            <div className={styles.lines}>
              {cart.map((l, i) => (
                <LineEditor key={l.id} line={l} index={i} all={cart} showErrors={reveal[1]} onRemove={remove} />
              ))}
              <div className={styles.addRow}>
                <button type="button" className="btn btn--quiet" onClick={addAnother} disabled={full}>
                  <Icon name="plus" size={18} />
                  {full ? `${MULTI_LINE.maxLines} lines is the maximum` : "Add another line"}
                </button>
                {!full && toDiscount > 0 ? (
                  <p className={styles.addHint}>
                    {toDiscount === 1 ? "One more line" : `${toDiscount} more lines`} and every line is{" "}
                    {money(MULTI_LINE.discountPerLine)} a month cheaper.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className={styles.groups}>
              <div className={styles.group}>
                <h3 className={styles.groupTitle}>Contact</h3>
                <div className={styles.grid2}>
                  <Field id={`${uid}-fn`} label="First name" error={showC("firstName")}>
                    {(a) => <input {...a} {...bindC("firstName")} className="input" autoComplete="given-name" />}
                  </Field>
                  <Field id={`${uid}-ln`} label="Last name" error={showC("lastName")}>
                    {(a) => <input {...a} {...bindC("lastName")} className="input" autoComplete="family-name" />}
                  </Field>
                  <Field
                    id={`${uid}-em`}
                    label="Email"
                    hint="For your receipt and eSIM instructions."
                    error={showC("email")}
                  >
                    {(a) => (
                      <input
                        {...a}
                        {...bindC("email")}
                        className="input"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        spellCheck={false}
                      />
                    )}
                  </Field>
                  <Field
                    id={`${uid}-ph`}
                    label="Contact phone"
                    hint="A number we can reach you on today."
                    error={showC("phone")}
                  >
                    {(a) => (
                      <input
                        {...a}
                        className="input input--mono"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        placeholder="(301) 555-0142"
                        value={formatPhone(customer.phone)}
                        onChange={(e) => setCustomer((c) => ({ ...c, phone: digits(e.target.value).slice(0, 10) }))}
                        onBlur={() => touch("c.phone")}
                      />
                    )}
                  </Field>
                </div>
              </div>

              <div className={styles.group}>
                <h3 className={styles.groupTitle}>{ships ? "Shipping address" : "Address"}</h3>
                <p className={styles.groupNote}>
                  {ships
                    ? "Physical SIMs and phones ship here, free."
                    : "Nothing ships on this order: every line is eSIM. We still need an address for your account."}
                </p>
                <Field id={`${uid}-ad`} label="Street address" error={showC("address")}>
                  {(a) => <input {...a} {...bindC("address")} className="input" autoComplete="street-address" />}
                </Field>
                <div className={styles.grid3}>
                  <Field id={`${uid}-ci`} label="City" error={showC("city")}>
                    {(a) => <input {...a} {...bindC("city")} className="input" autoComplete="address-level2" />}
                  </Field>
                  <Field id={`${uid}-st`} label="State" error={showC("state")}>
                    {(a) => (
                      <select {...a} {...bindC("state")} className="select" autoComplete="address-level1">
                        <option value="">Choose…</option>
                        {US_STATES.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field id={`${uid}-zp`} label="ZIP" error={showC("zip")}>
                    {(a) => (
                      <input
                        {...a}
                        className="input input--mono"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        maxLength={5}
                        value={customer.zip}
                        onChange={(e) => {
                          const zip = digits(e.target.value).slice(0, 5);
                          setCustomer((c) => {
                            const guess = zip.length === 5 && !c.state ? stateForZip(zip) : null;
                            return { ...c, zip, state: guess ?? c.state };
                          });
                        }}
                        onBlur={() => touch("c.zip")}
                      />
                    )}
                  </Field>
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className={styles.groups}>
              <p className="notice">
                <Icon name="shield" size={18} />
                <span>
                  <strong>Preview</strong> — no card is charged and nothing leaves this browser.
                </span>
              </p>
              <div className={styles.group}>
                <Field
                  id={`${uid}-cc`}
                  label="Card number"
                  error={showP("number")}
                  hint={
                    <>
                      No card handy?{" "}
                      <button type="button" className={styles.textBtn} onClick={fillTestCard}>
                        Use test card
                      </button>
                    </>
                  }
                >
                  {(a) => (
                    <input
                      {...a}
                      className="input input--mono"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="1234 1234 1234 1234"
                      value={formatCard(pay.number)}
                      onChange={(e) => setPay((p) => ({ ...p, number: digits(e.target.value).slice(0, 16) }))}
                      onBlur={() => touch("p.number")}
                    />
                  )}
                </Field>
                <div className={styles.grid2}>
                  <Field id={`${uid}-ex`} label="Expiry" error={showP("expiry")}>
                    {(a) => (
                      <input
                        {...a}
                        className="input input--mono"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        placeholder="MM / YY"
                        value={formatExpiry(pay.expiry)}
                        onChange={(e) => setPay((p) => ({ ...p, expiry: digits(e.target.value).slice(0, 4) }))}
                        onBlur={() => touch("p.expiry")}
                      />
                    )}
                  </Field>
                  <Field id={`${uid}-cv`} label="Security code" error={showP("cvc")}>
                    {(a) => (
                      <input
                        {...a}
                        className="input input--mono"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        placeholder="CVC"
                        maxLength={4}
                        value={pay.cvc}
                        onChange={(e) => setPay((p) => ({ ...p, cvc: digits(e.target.value).slice(0, 4) }))}
                        onBlur={() => touch("p.cvc")}
                      />
                    )}
                  </Field>
                </div>
                <Field id={`${uid}-nm`} label="Name on card" error={showP("name")}>
                  {(a) => (
                    <input
                      {...a}
                      className="input"
                      autoComplete="cc-name"
                      value={pay.name}
                      onChange={(e) => setPay((p) => ({ ...p, name: e.target.value }))}
                      onBlur={() => touch("p.name")}
                    />
                  )}
                </Field>
                <div className={styles.terms}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={pay.terms}
                      onChange={(e) => setPay((p) => ({ ...p, terms: e.target.checked }))}
                      aria-invalid={showP("terms") ? true : undefined}
                      aria-describedby={showP("terms") ? `${uid}-terms-err` : undefined}
                    />
                    <span>
                      I agree to the Punch Mobile terms of service and understand plans renew monthly until I cancel.
                    </span>
                  </label>
                  {showP("terms") ? (
                    <p id={`${uid}-terms-err`} className="field__error">
                      {showP("terms")}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          <div className={styles.actions}>
            {step > 1 ? (
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => goTo((step - 1) as Step)}
                disabled={placing}
              >
                <Icon name="arrow" size={18} className={styles.back} />
                Back
              </button>
            ) : (
              <Link href="/plans" className="link small">
                Keep shopping
              </Link>
            )}
            {step < 3 ? (
              <button type="submit" className="btn btn--solid">
                Continue <Icon name="arrow" className="arrow" />
              </button>
            ) : (
              <button
                type="submit"
                className="btn btn--primary btn--lg"
                aria-busy={placing || undefined}
                disabled={placing}
              >
                {placing ? "Placing order" : `Place order · ${money(totals.dueToday)}`}
              </button>
            )}
          </div>
        </form>
      </div>

      <aside className={styles.aside}>
        <OrderSummary />
      </aside>
    </div>
  );
}

function EmptyCart() {
  const from = Math.min(...PLANS.map((p) => p.price));
  const brands = [...new Set(PHONES.map((p) => p.brand))];
  const routes = [
    { href: "/plans", title: "Choose a plan", meta: `${PLANS.length} plans from ${money(from)}/mo per line` },
    { href: "/phones", title: "Shop phones", meta: `${PHONES.length} phones from ${brands.join(", ")}` },
    { href: "/activate", title: "Have a SIM already?", meta: "Activate it with the number on the card" },
  ];
  return (
    <div className={styles.empty}>
      <div className={styles.emptyHead}>
        <p className="eyebrow">Cart · 0 lines</p>
        <h2 className="h2">Your cart is empty.</h2>
        <p className="lede">Start with a plan, pick a phone, or activate a SIM you already have.</p>
      </div>
      <ol role="list" className={styles.routes}>
        {routes.map((r, i) => (
          <li key={r.href}>
            <Link href={r.href} className={styles.route}>
              <span className={styles.routeNo}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.routeTitle}>{r.title}</span>
              <span className={styles.routeMeta}>{r.meta}</span>
              <Icon name="arrow" className={styles.routeArrow} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
