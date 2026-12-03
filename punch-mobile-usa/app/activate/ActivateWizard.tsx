"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/Icon";
import {
  CARD_FIELDS,
  CardFields,
  EMPTY_CARD,
  validateCard,
  type CardInput,
} from "@/components/self-service/CardFields";
import {
  ChoiceCard,
  ChoiceRow,
  Field,
  Fieldset,
  fieldProps,
  focusFirstError,
  PlanChoices,
  TextButton,
} from "@/components/self-service/fields";
import { QrCode } from "@/components/self-service/QrCode";
import { Stepper, type StepDef } from "@/components/self-service/Stepper";
import { planById, PLANS, type Plan, type PlanId } from "@/lib/data";
import { fmtDate, money, useStore, WEB_AGENT, type Activation } from "@/lib/store";
import {
  assignNumber,
  checkIccid,
  DEMO_INPUTS,
  digits,
  formatPhone,
  isEmail,
  isPhone,
  isZip,
} from "@/lib/validate";
import { stateForZip, stateName } from "@/lib/zip";
import s from "./activate.module.css";

type Sim = "esim" | "psim";
type NumberMode = "new" | "port";
type Errors = Record<string, string | undefined>;

const FEATURED: Plan = PLANS.find((p) => p.featured) ?? PLANS[0];

const STEP_LABELS = ["SIM", "Plan", "Number", "Details", "Review & pay"];

const HEAD = [
  { title: "Which SIM are you activating?", intro: "The SIM card from your Punch kit, or an eSIM if your phone supports it." },
  { title: "Pick a plan", intro: "Unlimited talk & text on all of them. You can change plans later." },
  { title: "Choose your number", intro: "Get a new number, or bring the one you already have." },
  { title: "Your details", intro: "For your account and receipt." },
  { title: "Review & pay", intro: "Check your line, then pay for the first month." },
];

const CARRIERS = [
  "AT&T",
  "Verizon",
  "T-Mobile",
  "Cricket Wireless",
  "Metro by T-Mobile",
  "Boost Mobile",
  "Mint Mobile",
  "Visible",
  "Straight Talk",
  "Tracfone",
  "Consumer Cellular",
  "Other",
];

/** 555-01xx numbers are reserved for fiction, so the sample can never hit a real line. */
const SAMPLE_PORT = { phone: "(301) 555-0142", carrier: "Other", account: "4815162342", pin: "2468" };

/** Field keys in on-screen order — the first one with an error gets focus. */
const ORDER = [
  "iccid",
  "areaCode",
  "portPhone",
  "carrier",
  "account",
  "pin",
  "first",
  "last",
  "email",
  "zip",
  ...CARD_FIELDS.map((k) => `card-${k}`),
];

const formatIccid = (raw: string) =>
  digits(raw)
    .slice(0, 20)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

const EMPTY_PORT = { phone: "", carrier: "", account: "", pin: "" };
const EMPTY_DETAILS = { first: "", last: "", email: "", zip: "" };

export function ActivateWizard() {
  const uid = useId();
  const idFor = (k: string) => `${uid}-${k}`;
  const { recordActivation, agentId, hydrated } = useStore();

  const [step, setStep] = useState(0);
  const [sim, setSim] = useState<Sim>("psim");
  const [iccid, setIccid] = useState("");
  const [planId, setPlanId] = useState<PlanId>(FEATURED.id);
  const [numMode, setNumMode] = useState<NumberMode>("new");
  const [areaCode, setAreaCode] = useState("");
  const [port, setPort] = useState(EMPTY_PORT);
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Activation | null>(null);

  const headRef = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const view = done ? "done" : String(step);
  const lastView = useRef(view);

  const plan = planById(planId) ?? FEATURED;

  // Optional deep links: /activate?plan=uppercut&sim=esim
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const p = planById(q.get("plan"));
    if (p) setPlanId(p.id);
    const sm = q.get("sim");
    if (sm === "esim" || sm === "psim") setSim(sm);
    return () => window.clearTimeout(timer.current);
  }, []);

  // Move focus to the new heading when the step changes (not on first render).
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

  function validate(i: number): Errors {
    const e: Errors = {};
    if (i === 0 && sim === "psim") {
      const r = checkIccid(iccid);
      if (!r.ok) e.iccid = r.error;
    }
    if (i === 2) {
      if (numMode === "new") {
        if (areaCode && !/^[2-9]\d{2}$/.test(areaCode)) e.areaCode = "Area codes are 3 digits and don’t start with 0 or 1.";
      } else {
        if (!isPhone(port.phone)) e.portPhone = "Enter the 10-digit number you want to keep.";
        if (!port.carrier) e.carrier = "Choose your current carrier.";
        if (port.account.trim().length < 4) e.account = "Enter the account number from your current carrier.";
        if (!/^\d{4,15}$/.test(port.pin)) e.pin = "Enter your transfer PIN — 4 to 15 digits.";
      }
    }
    if (i === 3) {
      if (!details.first.trim()) e.first = "Enter your first name.";
      if (!details.last.trim()) e.last = "Enter your last name.";
      if (!isEmail(details.email)) e.email = "Enter an email like name@example.com.";
      if (!isZip(details.zip)) e.zip = "Enter a 5-digit ZIP code.";
      else if (!stateForZip(details.zip)) e.zip = "We couldn’t place that ZIP. Check the number.";
    }
    if (i === 4) {
      const c = validateCard(card);
      for (const k of CARD_FIELDS) if (c[k]) e[`card-${k}`] = c[k];
    }
    return e;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const errs = validate(step);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      focusFirstError(ORDER, errs, idFor);
      return;
    }
    if (step < 4) setStep(step + 1);
    else activate();
  }

  function goTo(i: number) {
    setErrors({});
    setStep(i);
  }

  function activate() {
    setBusy(true);
    timer.current = window.setTimeout(() => {
      const simNumber = sim === "psim" ? digits(iccid) : "";
      const ported = numMode === "port";
      const phone = ported
        ? digits(port.phone)
        : assignNumber(areaCode, simNumber || details.email.trim().toLowerCase());
      const rec = recordActivation({ planId, sim, iccid: simNumber || undefined, phone, ported });
      setBusy(false);
      setDone(rec);
    }, 1500);
  }

  function reset() {
    setStep(0);
    setSim("psim");
    setIccid("");
    setPlanId(FEATURED.id);
    setNumMode("new");
    setAreaCode("");
    setPort(EMPTY_PORT);
    setDetails(EMPTY_DETAILS);
    setCard(EMPTY_CARD);
    setErrors({});
    setDone(null);
  }

  if (done) {
    return <Success rec={done} headRef={headRef} onReset={reset} />;
  }

  const zipState = isZip(details.zip) ? stateForZip(details.zip) : null;
  const numberSummary =
    numMode === "port"
      ? `Transfer ${formatPhone(port.phone)}`
      : areaCode
        ? `New · area code ${areaCode}`
        : "New number";

  const stepDefs: StepDef[] = [
    { label: STEP_LABELS[0], value: sim === "esim" ? "eSIM" : `Physical SIM ··${digits(iccid).slice(-4)}` },
    { label: STEP_LABELS[1], value: `${plan.name} · ${money(plan.price)}/mo` },
    { label: STEP_LABELS[2], value: numberSummary },
    { label: STEP_LABELS[3], value: `${details.first} ${details.last}`.trim() },
    { label: STEP_LABELS[4] },
  ];

  const agentLine =
    hydrated && agentId ? (
      <p className={s.agent}>
        <span className="dot" aria-hidden="true" /> Activation credited to agent <b className="mono">{agentId}</b>
      </p>
    ) : null;

  return (
    <div className={`wrap ${s.layout}`}>
      <aside className={s.rail} aria-label="Activation progress">
        <Stepper steps={stepDefs} current={step} onJump={busy ? undefined : goTo} vertical label="Activation steps" />
        <div className={s.due}>
          <p className="eyebrow">Due today</p>
          <p className={s.dueAmount}>
            <span className="num">{money(plan.price)}</span>
          </p>
          <p className="small muted">
            First month of {plan.name}. Then {money(plan.price)}/mo, no contract.
          </p>
        </div>
        {agentLine}
      </aside>

      <form className={s.main} onSubmit={submit} noValidate>
        <div className={s.stepHead}>
          <p className="eyebrow">
            Step {step + 1} of {STEP_LABELS.length}
          </p>
          <h2 ref={headRef} tabIndex={-1} className={`h2 ${s.stepTitle}`}>
            {HEAD[step].title}
          </h2>
          <p className="muted">{HEAD[step].intro}</p>
        </div>

        <div className={`${s.stepBody} rise`} key={step}>
          {step === 0 ? (
            <>
              <Fieldset legend="SIM type">
                <ChoiceRow>
                  <ChoiceCard
                    name={`${uid}-sim`}
                    value="psim"
                    checked={sim === "psim"}
                    onChange={() => {
                      setSim("psim");
                      clear("iccid");
                    }}
                    icon="sim"
                    title="Physical SIM"
                    meta="The card from your Punch kit."
                  />
                  <ChoiceCard
                    name={`${uid}-sim`}
                    value="esim"
                    checked={sim === "esim"}
                    onChange={() => {
                      setSim("esim");
                      clear("iccid");
                    }}
                    icon="download"
                    title="eSIM"
                    meta="No card. Scan a QR code at the end."
                  />
                </ChoiceRow>
              </Fieldset>

              {sim === "psim" ? (
                <div className={s.simDetail}>
                  <Field
                    id={idFor("iccid")}
                    label="SIM number (ICCID)"
                    hint="19 or 20 digits, starting with 89."
                    error={errors.iccid}
                    action={
                      <TextButton
                        onClick={() => {
                          setIccid(formatIccid(DEMO_INPUTS.iccid));
                          clear("iccid");
                        }}
                      >
                        Use test SIM number
                      </TextButton>
                    }
                  >
                    <input
                      {...fieldProps(idFor("iccid"), errors.iccid, true)}
                      className="input input--mono"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="8901 0000 0000 0000 000"
                      value={iccid}
                      onChange={(e) => {
                        setIccid(formatIccid(e.target.value));
                        clear("iccid");
                      }}
                    />
                  </Field>
                  <SimCardHint />
                </div>
              ) : (
                <div className={s.esimNote}>
                  <ol role="list" className={s.miniSteps}>
                    <li>
                      <span className={s.n}>01</span>
                      Finish these steps and pay for the first month.
                    </li>
                    <li>
                      <span className={s.n}>02</span>
                      We show a QR code on screen.
                    </li>
                    <li>
                      <span className={s.n}>03</span>
                      Scan it from your phone’s settings to add the line.
                    </li>
                  </ol>
                  <p className="small muted">
                    Your phone needs to support eSIM. Not sure?{" "}
                    <Link href="/bring-your-phone" className="link">
                      Check it with your IMEI
                    </Link>
                  </p>
                </div>
              )}
            </>
          ) : null}

          {step === 1 ? (
            <PlanChoices name={`${uid}-plan`} legend="Plan" value={planId} onChange={setPlanId} />
          ) : null}

          {step === 2 ? (
            <>
              <Fieldset legend="Number">
                <ChoiceRow>
                  <ChoiceCard
                    name={`${uid}-num`}
                    value="new"
                    checked={numMode === "new"}
                    onChange={() => {
                      setNumMode("new");
                      setErrors({});
                    }}
                    icon="plus"
                    title="Get a new number"
                    meta="Pick an area code, or we’ll assign one."
                  />
                  <ChoiceCard
                    name={`${uid}-num`}
                    value="port"
                    checked={numMode === "port"}
                    onChange={() => {
                      setNumMode("port");
                      setErrors({});
                    }}
                    icon="refresh"
                    title="Keep my number"
                    meta="Transfer it from your current carrier."
                  />
                </ChoiceRow>
              </Fieldset>

              {numMode === "new" ? (
                <Field
                  id={idFor("areaCode")}
                  label="Area code"
                  optional
                  hint="Three digits. Leave it blank and we’ll assign one."
                  error={errors.areaCode}
                  className={s.short}
                >
                  <input
                    {...fieldProps(idFor("areaCode"), errors.areaCode, true)}
                    className="input input--mono"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="301"
                    maxLength={3}
                    value={areaCode}
                    onChange={(e) => {
                      setAreaCode(digits(e.target.value).slice(0, 3));
                      clear("areaCode");
                    }}
                  />
                </Field>
              ) : (
                <div className={s.port}>
                  <div className={s.portHead}>
                    <p className="eyebrow">Transfer details</p>
                    <TextButton
                      onClick={() => {
                        setPort(SAMPLE_PORT);
                        clear("portPhone", "carrier", "account", "pin");
                      }}
                    >
                      Use sample details
                    </TextButton>
                  </div>
                  <div className="form-row">
                    <Field id={idFor("portPhone")} label="Number to transfer" error={errors.portPhone}>
                      <input
                        {...fieldProps(idFor("portPhone"), errors.portPhone)}
                        className="input input--mono"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="(301) 555-0142"
                        value={port.phone}
                        onChange={(e) => {
                          setPort({ ...port, phone: formatPhone(e.target.value) });
                          clear("portPhone");
                        }}
                      />
                    </Field>
                    <Field id={idFor("carrier")} label="Current carrier" error={errors.carrier}>
                      <select
                        {...fieldProps(idFor("carrier"), errors.carrier)}
                        className="select"
                        value={port.carrier}
                        onChange={(e) => {
                          setPort({ ...port, carrier: e.target.value });
                          clear("carrier");
                        }}
                      >
                        <option value="" disabled>
                          Choose…
                        </option>
                        {CARRIERS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="form-row">
                    <Field
                      id={idFor("account")}
                      label="Account number"
                      hint="From your current carrier’s app or bill."
                      error={errors.account}
                    >
                      <input
                        {...fieldProps(idFor("account"), errors.account, true)}
                        className="input input--mono"
                        autoComplete="off"
                        value={port.account}
                        onChange={(e) => {
                          setPort({ ...port, account: e.target.value.replace(/\s/g, "").slice(0, 20) });
                          clear("account");
                        }}
                      />
                    </Field>
                    <Field
                      id={idFor("pin")}
                      label="Transfer PIN"
                      hint="Also called a port-out or number transfer PIN."
                      error={errors.pin}
                    >
                      <input
                        {...fieldProps(idFor("pin"), errors.pin, true)}
                        className="input input--mono"
                        inputMode="numeric"
                        autoComplete="off"
                        value={port.pin}
                        onChange={(e) => {
                          setPort({ ...port, pin: digits(e.target.value).slice(0, 15) });
                          clear("pin");
                        }}
                      />
                    </Field>
                  </div>
                  <div className={s.callout}>
                    <Icon name="shield" className={s.calloutIcon} />
                    <p>
                      <strong>Don’t cancel your old service.</strong> The transfer closes it for you once your number
                      moves to Punch.
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : null}

          {step === 3 ? (
            <div className={s.fields}>
              <div className="form-row">
                <Field id={idFor("first")} label="First name" error={errors.first}>
                  <input
                    {...fieldProps(idFor("first"), errors.first)}
                    className="input"
                    autoComplete="given-name"
                    value={details.first}
                    onChange={(e) => {
                      setDetails({ ...details, first: e.target.value });
                      clear("first");
                    }}
                  />
                </Field>
                <Field id={idFor("last")} label="Last name" error={errors.last}>
                  <input
                    {...fieldProps(idFor("last"), errors.last)}
                    className="input"
                    autoComplete="family-name"
                    value={details.last}
                    onChange={(e) => {
                      setDetails({ ...details, last: e.target.value });
                      clear("last");
                    }}
                  />
                </Field>
              </div>
              <Field id={idFor("email")} label="Email" hint="Your receipt and account emails go here." error={errors.email}>
                <input
                  {...fieldProps(idFor("email"), errors.email, true)}
                  className="input"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={details.email}
                  onChange={(e) => {
                    setDetails({ ...details, email: e.target.value });
                    clear("email");
                  }}
                />
              </Field>
              <Field
                id={idFor("zip")}
                label="Service address ZIP"
                hint={
                  <>
                    {zipState ? (
                      <span className={s.zipState}>
                        <span className="mono">{zipState}</span> {stateName(zipState)} ·{" "}
                      </span>
                    ) : null}
                    Where you’ll mostly use this line. It’s the location emergency services get when you call 911 over
                    Wi-Fi.
                  </>
                }
                error={errors.zip}
                className={s.short}
              >
                <input
                  {...fieldProps(idFor("zip"), errors.zip, true)}
                  className="input input--mono"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="21620"
                  maxLength={5}
                  value={details.zip}
                  onChange={(e) => {
                    setDetails({ ...details, zip: digits(e.target.value).slice(0, 5) });
                    clear("zip");
                  }}
                />
              </Field>
            </div>
          ) : null}

          {step === 4 ? (
            <>
              <dl className={s.review}>
                <ReviewRow label="SIM" onEdit={() => goTo(0)} disabled={busy}>
                  {sim === "esim" ? (
                    "eSIM — QR code after you pay"
                  ) : (
                    <>
                      Physical SIM <span className="mono">{formatIccid(iccid)}</span>
                    </>
                  )}
                </ReviewRow>
                <ReviewRow label="Plan" onEdit={() => goTo(1)} disabled={busy}>
                  {plan.name} · {plan.data} high-speed data · {money(plan.price)}/mo
                </ReviewRow>
                <ReviewRow label="Number" onEdit={() => goTo(2)} disabled={busy}>
                  {numMode === "port" ? (
                    <>
                      Keep <span className="mono">{formatPhone(port.phone)}</span>, transferring from {port.carrier}
                    </>
                  ) : areaCode ? (
                    <>
                      New number in area code <span className="mono">{areaCode}</span>
                    </>
                  ) : (
                    "New number, assigned for you"
                  )}
                </ReviewRow>
                <ReviewRow label="Account" onEdit={() => goTo(3)} disabled={busy}>
                  {details.first} {details.last} · {details.email}
                </ReviewRow>
                <ReviewRow label="Service ZIP" onEdit={() => goTo(3)} disabled={busy}>
                  <span className="mono">{details.zip}</span>
                  {zipState ? ` · ${stateName(zipState)}` : ""}
                </ReviewRow>
              </dl>

              <div className={s.dueRow}>
                <div>
                  <p className="eyebrow">Due today</p>
                  <p className="small muted">
                    First month of {plan.name}. Renews at {money(plan.price)}/mo.
                  </p>
                </div>
                <p className={s.dueBig}>
                  <span className="num">{money(plan.price)}</span>
                </p>
              </div>

              <CardFields
                idPrefix={uid}
                value={card}
                errors={{
                  number: errors["card-number"],
                  expiry: errors["card-expiry"],
                  cvc: errors["card-cvc"],
                }}
                onChange={(next, changed) => {
                  setCard(next);
                  clear(...changed.map((k) => `card-${k}`));
                }}
                disabled={busy}
              />
            </>
          ) : null}
        </div>

        <div className={s.actions}>
          {step > 0 ? (
            <button type="button" className="btn btn--quiet" onClick={() => goTo(step - 1)} disabled={busy}>
              Back
            </button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <button type="submit" className="btn btn--solid btn--lg">
              Continue <Icon name="arrow" className="arrow" />
            </button>
          ) : (
            <button type="submit" className="btn btn--primary btn--lg" aria-busy={busy || undefined} disabled={busy}>
              {busy ? "Activating" : `Activate & pay ${money(plan.price)}`}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function ReviewRow({
  label,
  onEdit,
  disabled,
  children,
}: {
  label: string;
  onEdit: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={s.reviewRow}>
      <dt>{label}</dt>
      <dd>{children}</dd>
      <dd className={s.reviewEdit}>
        <button type="button" className={s.editBtn} onClick={onEdit} disabled={disabled}>
          Edit<span className="sr-only"> {label}</span>
        </button>
      </dd>
    </div>
  );
}

/** Drawing of a SIM kit card showing where the ICCID is printed. */
function SimCardHint() {
  return (
    <figure className={s.simHint}>
      <div className={s.simArt} aria-hidden="true">
        <span className={s.simCut}>
          <span className={s.simChip} />
        </span>
        <span className={s.simBarcode} />
        <span className={s.simIccid}>
          <span className={s.simTag}>ICCID</span>
          8901 •••• •••• •••• •••
        </span>
      </div>
      <figcaption className="field__hint">
        It’s printed on the plastic card your SIM came in, usually under the barcode — and in tiny type on the SIM
        itself.
      </figcaption>
    </figure>
  );
}

function Success({
  rec,
  headRef,
  onReset,
}: {
  rec: Activation;
  headRef: RefObject<HTMLHeadingElement | null>;
  onReset: () => void;
}) {
  const plan = planById(rec.planId) ?? FEATURED;
  const esim = rec.sim === "esim";

  const next = [
    ...(esim
      ? [
          {
            title: "Scan the code",
            text: "iPhone: Settings → Cellular → Add eSIM. Android: look for SIMs or SIM manager in Settings, then add an eSIM.",
          },
        ]
      : [{ title: "Check the SIM is in", text: "Power the phone off, put the Punch SIM in the tray, and power it back on." }]),
    { title: "Restart your phone", text: "A restart makes the phone pick up the new line and its settings." },
    { title: "Make a test call", text: "Call someone you know, or your own voicemail, to check calls go through." },
    ...(rec.ported
      ? [
          {
            title: "Your number moves over shortly",
            text: "When the transfer completes, your old line stops working and this phone takes over the number.",
          },
        ]
      : []),
  ];

  return (
    <div className={`wrap ${s.success}`}>
      <div className={s.successHead}>
        <p className="eyebrow">Activation complete</p>
        <h2 ref={headRef} tabIndex={-1} className={`h1 ${s.stepTitle}`}>
          You’re on Punch.
        </h2>
        <p className="lede">
          {esim
            ? "Scan the code below to add your line, then restart your phone."
            : "Your line is set up. Restart your phone and make a test call."}
        </p>
      </div>

      <div className={s.successGrid}>
        <article className={`on-ink ${s.ticket}`} aria-labelledby={`${rec.id}-num`}>
          <div className={s.ticketTop}>
            <span className="badge badge--ok">
              <span className="dot" /> Active
            </span>
            <span className={s.holes} role="img" aria-label={`Plan level ${plan.punch} of 4`}>
              {[1, 2, 3, 4].map((i) => (
                <i key={i} data-punched={i <= plan.punch} />
              ))}
            </span>
          </div>
          <p className="eyebrow">{rec.ported ? "Your number · transfer in progress" : "Your new number"}</p>
          <p id={`${rec.id}-num`} className={s.bigNumber}>
            {formatPhone(rec.phone)}
          </p>
          <div className={s.perf} aria-hidden="true" />
          <dl className={`kv ${s.ticketKv}`}>
            <dt>Plan</dt>
            <dd>
              {plan.name} · {plan.data} · {money(plan.price)}/mo
            </dd>
            <dt>SIM</dt>
            <dd>{esim ? "eSIM" : <span className="mono">··{rec.iccid?.slice(-4)}</span>}</dd>
            <dt>Activation ID</dt>
            <dd className="mono">{rec.id}</dd>
            <dt>Activated</dt>
            <dd>{fmtDate(rec.createdAt)}</dd>
            {rec.agentId !== WEB_AGENT ? (
              <>
                <dt>Credited to</dt>
                <dd>
                  Agent <span className="mono">{rec.agentId}</span>
                </dd>
              </>
            ) : null}
          </dl>
        </article>

        <div className={s.successSide}>
          {esim ? (
            <figure className={s.qrFig}>
              <div className={s.qrBox}>
                <QrCode text={`LPA:1$demo.punchmobile.invalid$${rec.id}`} label="Demo eSIM QR code" />
              </div>
              <figcaption className={s.qrCaption}>
                <span className="badge badge--warn">Demo code</span>
                <span className="small muted">
                  Not a real eSIM profile. In the live service, this is the code your phone scans to download the line.
                </span>
              </figcaption>
            </figure>
          ) : null}

          <div>
            <h3 className="eyebrow">Next steps</h3>
            <ol role="list" className={s.nextSteps}>
              {next.map((n, i) => (
                <li key={n.title}>
                  <span className={s.n}>{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className={s.nextTitle}>{n.title}</p>
                    <p className="small muted">{n.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className={s.successActions}>
            <Link href="/account" className="btn btn--solid btn--lg">
              Go to my account <Icon name="arrow" className="arrow" />
            </Link>
            <Link href="/refill" className="link">
              Refill or add data
            </Link>
          </div>
          <button type="button" className={`btn btn--quiet btn--sm ${s.again}`} onClick={onReset}>
            Activate another SIM
          </button>
        </div>
      </div>
    </div>
  );
}
