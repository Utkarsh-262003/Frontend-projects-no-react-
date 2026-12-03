"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { Icon } from "@/components/Icon";
import {
  CARD_FIELDS,
  CardFields,
  cardBrand,
  EMPTY_CARD,
  validateCard,
  type CardInput,
} from "@/components/self-service/CardFields";
import {
  ChoiceCard,
  Field,
  Fieldset,
  fieldProps,
  focusFirstError,
  PlanChoices,
  TextButton,
} from "@/components/self-service/fields";
import { Stepper } from "@/components/self-service/Stepper";
import { ADD_ONS, planById, PLANS, type Plan, type PlanId } from "@/lib/data";
import { fmtDate, money, useStore, WEB_AGENT, type Activation, type Refill } from "@/lib/store";
import { digits, formatPhone, isEmail, isPhone } from "@/lib/validate";
import { hash } from "@/lib/zip";
import s from "./refill.module.css";

type Mode = "renew" | "switch" | "addons";
type Errors = Record<string, string | undefined>;
type Item = { label: string; amount: number };

type SampleAccount = {
  plan: Plan;
  renewsOn: string;
  daysLeft: number;
  usedGb: number;
  fromActivation: boolean;
};

/** 555-01xx is reserved for fiction. This one lands on a capped plan, so the usage meter shows. */
const TEST_NUMBER = "3015550100";
const STEPS = [{ label: "Find line" }, { label: "Choose" }, { label: "Pay" }];
const HEAD = [
  { title: "Find your line", intro: "Enter the Punch number you want to refill." },
  { title: "Choose what to pay for", intro: "Renew your plan, switch to another one, or just add data." },
  { title: "Pay", intro: "Where to send the receipt, and the card to pay with." },
];
const ORDER = ["phone", "switchTo", "addons", "email", ...CARD_FIELDS.map((k) => `card-${k}`)];
const DAY = 86_400_000;

const round1 = (n: number) => Math.round(n * 10) / 10;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const maskPhone = (raw: string) => `(•••) •••-${digits(raw).slice(-4)}`;

/**
 * A believable, stable SAMPLE account for any number. If the number was activated in
 * this browser, its plan and dates follow that activation instead.
 */
function sampleAccount(phone: string, activations: Activation[]): SampleAccount {
  const h = hash(phone);
  const today = startOfDay(new Date());
  const act = activations.find((a) => digits(a.phone) === phone);
  const plan = (act ? planById(act.planId) : undefined) ?? PLANS[h % PLANS.length];

  const daysLeft = 1 + ((h >>> 5) % 28);
  const renewsOn = new Date(today.getTime() + daysLeft * DAY).toISOString();

  if (act) {
    // A line activated in this browser is new, so keep its usage low.
    const daysActive = Math.max(0, Math.round((today.getTime() - startOfDay(new Date(act.createdAt)).getTime()) / DAY));
    const used = round1(0.2 + daysActive * 0.4);
    return { plan, renewsOn, daysLeft, usedGb: plan.dataGb ? Math.min(used, plan.dataGb) : used, fromActivation: true };
  }

  const frac = 0.12 + ((h >>> 11) % 80) / 100;
  return {
    plan,
    renewsOn,
    daysLeft,
    usedGb: plan.dataGb ? round1(plan.dataGb * frac) : round1(6 + frac * 40),
    fromActivation: false,
  };
}

export function RefillFlow() {
  const uid = useId();
  const idFor = (k: string) => `${uid}-${k}`;
  const { recordRefill, activations, agentId, hydrated } = useStore();

  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState("");
  const [finding, setFinding] = useState(false);
  const [account, setAccount] = useState<SampleAccount | null>(null);
  const [mode, setMode] = useState<Mode>("renew");
  const [switchTo, setSwitchTo] = useState<PlanId | null>(null);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [errors, setErrors] = useState<Errors>({});
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<{ refill: Refill; paidWith: string; email: string } | null>(null);

  const headRef = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const view = receipt ? "done" : String(step);
  const lastView = useRef(view);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    headRef.current?.focus();
  }, [view]);

  function clear(...keys: string[]) {
    setErrors((e) => {
      if (!keys.some((k) => e[k])) return e;
      const next = { ...e };
      for (const k of keys) delete next[k];
      return next;
    });
  }

  function fail(errs: Errors): boolean {
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      focusFirstError(ORDER, errs, idFor);
      return true;
    }
    return false;
  }

  // Changing the number after a lookup starts over.
  function changePhone(value: string) {
    setPhone(formatPhone(value));
    clear("phone");
    if (account || finding) {
      window.clearTimeout(timer.current);
      setFinding(false);
      setAccount(null);
      setStep(0);
    }
  }

  function lookUp(value: string) {
    if (fail(isPhone(value) ? {} : { phone: "Enter the 10-digit Punch number." })) return;
    window.clearTimeout(timer.current);
    setFinding(true);
    setAccount(null);
    timer.current = window.setTimeout(() => {
      setFinding(false);
      setAccount(sampleAccount(digits(value), activations));
      setMode("renew");
      setSwitchTo(null);
      setAddOns([]);
    }, 800);
  }

  function find(e: FormEvent) {
    e.preventDefault();
    lookUp(phone);
  }

  const switchPlan = planById(switchTo);
  const payPlan = !account ? null : mode === "renew" ? account.plan : mode === "switch" ? (switchPlan ?? null) : null;
  const items: Item[] = [];
  if (payPlan) {
    items.push({ label: `${payPlan.name} plan · 1 month${mode === "switch" ? " (switch)" : ""}`, amount: payPlan.price });
  }
  for (const a of ADD_ONS) if (addOns.includes(a.id)) items.push({ label: a.name, amount: a.price });
  const total = items.reduce((t, i) => t + i.amount, 0);

  function toPay(e: FormEvent) {
    e.preventDefault();
    const errs: Errors = {};
    if (mode === "switch" && !switchPlan) errs.switchTo = "Choose the plan you want to switch to.";
    if (mode === "addons" && addOns.length === 0) errs.addons = "Pick at least one add-on, or renew your plan.";
    if (fail(errs)) return;
    setStep(2);
  }

  function pay(e: FormEvent) {
    e.preventDefault();
    if (paying) return;
    const errs: Errors = {};
    if (!isEmail(email)) errs.email = "Enter an email like name@example.com.";
    const c = validateCard(card);
    for (const k of CARD_FIELDS) if (c[k]) errs[`card-${k}`] = c[k];
    if (fail(errs)) return;
    setPaying(true);
    const snapshot = { items: [...items], total };
    timer.current = window.setTimeout(() => {
      const rec = recordRefill({ phone: digits(phone), items: snapshot.items, total: snapshot.total });
      setPaying(false);
      setReceipt({
        refill: rec,
        paidWith: `${cardBrand(card.number)} ending ${digits(card.number).slice(-4)}`,
        email: email.trim(),
      });
    }, 1200);
  }

  function goTo(i: number) {
    setErrors({});
    setStep(i);
  }

  function reset() {
    setStep(0);
    setPhone("");
    setAccount(null);
    setMode("renew");
    setSwitchTo(null);
    setAddOns([]);
    setEmail("");
    setCard(EMPTY_CARD);
    setErrors({});
    setReceipt(null);
  }

  if (receipt) {
    return (
      <section className={`section ${s.flowSection}`} aria-label="Refill receipt">
        <ReceiptView data={receipt} headRef={headRef} onReset={reset} />
      </section>
    );
  }

  const lastActivation = hydrated ? activations[0] : undefined;

  return (
    <section className={`section ${s.flowSection}`} aria-label="Refill">
      <div className={`wrap ${s.layout}`}>
        <div className={s.main}>
          <Stepper steps={STEPS} current={step} onJump={paying ? undefined : goTo} label="Refill steps" />

          <div className={s.stepHead}>
            <p className="eyebrow">
              Step {step + 1} of {STEPS.length}
            </p>
            <h2 ref={headRef} tabIndex={-1} className={`h2 ${s.stepTitle}`}>
              {HEAD[step].title}
            </h2>
            <p className="muted">{HEAD[step].intro}</p>
          </div>

          {step === 0 ? (
            <div className={`${s.stepBody} rise`}>
              <form onSubmit={find} noValidate className={s.findForm}>
                <Field
                  id={idFor("phone")}
                  label="Punch number"
                  hint="The 10-digit number of the line you’re paying for."
                  error={errors.phone}
                  action={
                    <TextButton onClick={() => changePhone(TEST_NUMBER)} disabled={finding}>
                      Use a test number
                    </TextButton>
                  }
                >
                  <div className="inline-form">
                    <input
                      {...fieldProps(idFor("phone"), errors.phone, true)}
                      className="input input--mono input--xl"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="(301) 555-0100"
                      value={phone}
                      onChange={(e) => changePhone(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn--solid btn--lg"
                      aria-busy={finding || undefined}
                      disabled={finding}
                    >
                      {finding ? "Finding" : "Find my line"}
                    </button>
                  </div>
                </Field>
                {lastActivation && !account && !finding ? (
                  <p className="field__hint">
                    Activated a line in this browser?{" "}
                    <TextButton
                      onClick={() => {
                        setPhone(formatPhone(lastActivation.phone));
                        clear("phone");
                        lookUp(lastActivation.phone);
                      }}
                    >
                      Use {formatPhone(lastActivation.phone)}
                    </TextButton>
                  </p>
                ) : null}
              </form>

              <div aria-live="polite">
                {account ? <AccountCard account={account} phone={phone} titleId={idFor("acct")} /> : null}
              </div>

              {account ? (
                <div className={s.actions}>
                  <span />
                  <button type="button" className="btn btn--solid btn--lg" onClick={() => goTo(1)}>
                    Refill this line <Icon name="arrow" className="arrow" />
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 1 && account ? (
            <form onSubmit={toPay} noValidate className={`${s.stepBody} rise`}>
              <Fieldset legend="What are you paying for?">
                <div className={s.modes}>
                  <ChoiceCard
                    name={`${uid}-mode`}
                    value="renew"
                    checked={mode === "renew"}
                    onChange={() => {
                      setMode("renew");
                      clear("switchTo", "addons");
                    }}
                    title={`Renew ${account.plan.name}`}
                    meta={`${money(account.plan.price)} for another month on your current plan.`}
                  />
                  <ChoiceCard
                    name={`${uid}-mode`}
                    value="switch"
                    checked={mode === "switch"}
                    onChange={() => {
                      setMode("switch");
                      clear("addons");
                    }}
                    title="Switch plan"
                    meta="Pay for next month on a different plan."
                  />
                  <ChoiceCard
                    name={`${uid}-mode`}
                    value="addons"
                    checked={mode === "addons"}
                    onChange={() => {
                      setMode("addons");
                      clear("switchTo");
                    }}
                    title="Add-ons only"
                    meta="Top up data or hotspot until renewal."
                  />
                </div>
              </Fieldset>

              {mode === "switch" ? (
                <PlanChoices
                  name={`${uid}-plan`}
                  legend="New plan"
                  value={switchTo}
                  onChange={(id) => {
                    setSwitchTo(id);
                    clear("switchTo");
                  }}
                  plans={PLANS.filter((p) => p.id !== account.plan.id)}
                  error={errors.switchTo}
                  errorId={idFor("switchTo")}
                />
              ) : null}

              <Fieldset
                legend={mode === "addons" ? "Add-ons" : "Add-ons (optional)"}
                hint="Data and hotspot add-ons last until your plan renews."
                error={errors.addons}
                errorId={idFor("addons")}
              >
                <ul role="list" className={s.addons}>
                  {ADD_ONS.map((a) => (
                    <li key={a.id}>
                      <label className={`check ${s.addon}`}>
                        <input
                          type="checkbox"
                          checked={addOns.includes(a.id)}
                          onChange={(e) => {
                            setAddOns((list) => (e.target.checked ? [...list, a.id] : list.filter((x) => x !== a.id)));
                            clear("addons");
                          }}
                        />
                        <span className={s.addonBody}>
                          <span className={s.addonName}>{a.name}</span>
                          <span className={s.addonDetail}>{a.detail}</span>
                        </span>
                        <span className={s.addonPrice}>+{money(a.price)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Fieldset>

              <div className={s.actions}>
                <button type="button" className="btn btn--quiet" onClick={() => goTo(0)}>
                  Back
                </button>
                <button type="submit" className="btn btn--solid btn--lg">
                  Continue to payment <Icon name="arrow" className="arrow" />
                </button>
              </div>
            </form>
          ) : null}

          {step === 2 && account ? (
            <form onSubmit={pay} noValidate className={`${s.stepBody} rise`}>
              <Field
                id={idFor("email")}
                label="Receipt email"
                hint="Your receipt shows on screen."
                error={errors.email}
              >
                <input
                  {...fieldProps(idFor("email"), errors.email, true)}
                  className="input"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  disabled={paying}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clear("email");
                  }}
                />
              </Field>

              <CardFields
                idPrefix={uid}
                value={card}
                errors={{ number: errors["card-number"], expiry: errors["card-expiry"], cvc: errors["card-cvc"] }}
                onChange={(next, changed) => {
                  setCard(next);
                  clear(...changed.map((k) => `card-${k}`));
                }}
                disabled={paying}
              />

              <div className={s.actions}>
                <button type="button" className="btn btn--quiet" onClick={() => goTo(1)} disabled={paying}>
                  Back
                </button>
                <button
                  type="submit"
                  className="btn btn--primary btn--lg"
                  aria-busy={paying || undefined}
                  disabled={paying}
                >
                  {paying ? "Paying" : `Pay ${money(total)}`}
                </button>
              </div>
            </form>
          ) : null}
        </div>

        <aside className={`panel ${s.summary}`} aria-label="Refill summary">
          <p className="eyebrow">Your refill</p>
          {account ? (
            <>
              <div className={s.sumLine}>
                <span className="mono">{maskPhone(phone)}</span>
                <span className="small muted">{account.plan.name} plan</span>
              </div>
              {items.length ? (
                <ul role="list" className={s.sumItems}>
                  {items.map((i) => (
                    <li key={i.label}>
                      <span>{i.label}</span>
                      <span className="mono">{money(i.amount)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`small muted ${s.sumEmpty}`}>Nothing selected yet.</p>
              )}
              <div className={s.sumTotal}>
                <span>Total today</span>
                <span className={s.sumTotalNum} aria-live="polite">
                  {money(total)}
                </span>
              </div>
            </>
          ) : (
            <p className={`small muted ${s.sumEmpty}`}>
              {finding ? "Looking up your line…" : "Find your line to start. Your total builds here as you choose."}
            </p>
          )}
          {hydrated && agentId ? (
            <p className={s.agent}>
              <span className="dot" aria-hidden="true" /> Credited to agent <b className="mono">{agentId}</b>
            </p>
          ) : null}
          <p className={s.sumFoot}>
            Want it automatic?{" "}
            <Link href="/account" className={s.inlineLink}>
              Turn on auto-refill
            </Link>{" "}
            in your account.
          </p>
        </aside>
      </div>
    </section>
  );
}

function AccountCard({ account, phone, titleId }: { account: SampleAccount; phone: string; titleId: string }) {
  const { plan } = account;
  const pct = plan.dataGb ? Math.min(1, account.usedGb / plan.dataGb) : 0;
  return (
    <section className={`${s.account} rise`} aria-labelledby={titleId}>
      <div className={s.accountHead}>
        <h3 id={titleId} className="eyebrow">
          Line found
        </h3>
        <span className="badge">Sample account</span>
      </div>
      <p className={s.masked}>{maskPhone(phone)}</p>
      <dl className={s.accountSpecs}>
        <div>
          <dt>Current plan</dt>
          <dd>
            {plan.name} · {money(plan.price)}/mo
          </dd>
        </div>
        <div>
          <dt>Renews</dt>
          <dd>
            {fmtDate(account.renewsOn)}{" "}
            <span className="muted">
              · in {account.daysLeft} {account.daysLeft === 1 ? "day" : "days"}
            </span>
          </dd>
        </div>
      </dl>
      <div className={s.usage}>
        <div className={s.usageHead}>
          <span className="eyebrow">High-speed data</span>
          <span className="mono small">
            {plan.dataGb ? `${account.usedGb} of ${plan.dataGb} GB used` : `${account.usedGb} GB used · ${plan.data}`}
          </span>
        </div>
        {plan.dataGb ? (
          <div className="meter" aria-hidden="true">
            <span style={{ transform: `scaleX(${pct})` }} />
          </div>
        ) : (
          <p className="small muted">{plan.name} has no high-speed data cap.</p>
        )}
      </div>
      {account.fromActivation ? (
        <p className={s.accountFine}>Matches the line you activated in this browser.</p>
      ) : null}
    </section>
  );
}

const PRINT_ONLY_RECEIPT = (flowClass: string) => {
  const cls = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(flowClass) : flowClass;
  return `@media print { body > :not(main) { display: none !important; } main > :not(.${cls}) { display: none !important; } }`;
};

function ReceiptView({
  data,
  headRef,
  onReset,
}: {
  data: { refill: Refill; paidWith: string; email: string };
  headRef: RefObject<HTMLHeadingElement | null>;
  onReset: () => void;
}) {
  const { refill } = data;
  const time = new Date(refill.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <div className={`wrap ${s.done}`}>
      {/* Site chrome lives outside this tree, so the print rule that hides it has to be global. */}
      <style>{PRINT_ONLY_RECEIPT(s.flowSection)}</style>

      <div className={`${s.doneHead} ${s.noPrint}`}>
        <p className="eyebrow">Refill complete</p>
        <h2 ref={headRef} tabIndex={-1} className={`h2 ${s.stepTitle}`}>
          Paid. Your line is refilled.
        </h2>
      </div>

      <article className={s.receipt} aria-labelledby={`${refill.id}-title`}>
        <header className={s.receiptHead}>
          <div>
            <p className={s.brand}>Punch Mobile USA</p>
            <h3 id={`${refill.id}-title`} className="eyebrow">
              Receipt
            </h3>
          </div>
          <span className="badge badge--ok">
            <span className="dot" /> Paid
          </span>
        </header>

        <div className={s.confirm}>
          <p className="eyebrow">Confirmation</p>
          <p className={s.confirmId}>{refill.id}</p>
        </div>

        <dl className={`kv ${s.receiptKv}`}>
          <dt>Date</dt>
          <dd>
            {fmtDate(refill.createdAt)}, {time}
          </dd>
          <dt>Line</dt>
          <dd className="mono">{maskPhone(refill.phone)}</dd>
          <dt>Paid with</dt>
          <dd>{data.paidWith}</dd>
          <dt>Receipt email</dt>
          <dd>{data.email}</dd>
          {refill.agentId !== WEB_AGENT ? (
            <>
              <dt>Agent</dt>
              <dd className="mono">{refill.agentId}</dd>
            </>
          ) : null}
        </dl>

        <div className={s.perf} aria-hidden="true" />

        <table className={`table ${s.receiptTable}`}>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="r">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {refill.items.map((i) => (
              <tr key={i.label}>
                <td>{i.label}</td>
                <td className="r mono">{money(i.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td className={`r ${s.receiptTotal}`}>{money(refill.total)}</td>
            </tr>
          </tfoot>
        </table>

        <p className={s.receiptFine}>Preview receipt. No payment was taken and no email was sent.</p>
      </article>

      <div className={`${s.doneActions} ${s.noPrint}`}>
        <button type="button" className="btn btn--solid" onClick={() => window.print()}>
          <Icon name="download" size={18} /> Print receipt
        </button>
        <button type="button" className="btn btn--quiet" onClick={onReset}>
          Refill another number
        </button>
        <Link href="/account" className="link">
          Turn on auto-refill <Icon name="arrow" size={16} />
        </Link>
      </div>
    </div>
  );
}
