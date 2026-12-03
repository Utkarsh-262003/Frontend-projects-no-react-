"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { linePrice, PLANS, phoneById, planById } from "@/lib/data";
import { money, useStore, type CartLine, type LineNumber } from "@/lib/store";
import { checkImei, DEMO_INPUTS, digits, formatImei, formatPhone, isPhone, luhn } from "@/lib/validate";
import { DeviceSwatch } from "./DeviceSwatch";
import { Field } from "./Field";
import styles from "./LineEditor.module.css";

export const CARRIERS = [
  "AT&T",
  "Verizon",
  "T-Mobile",
  "Boost Mobile",
  "Cricket Wireless",
  "Metro by T-Mobile",
  "Mint Mobile",
  "Visible",
  "US Mobile",
  "Tracfone",
  "Other",
];

type PortNumber = Extract<LineNumber, { kind: "port" }>;
type ErrorKey = "imei" | "sim" | "areaCode" | "portPhone" | "carrier" | "account" | "pin";
export type LineErrors = Partial<Record<ErrorKey, string>>;

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Everything that must be true of a line before checkout can move on. Pure, so the flow can gate on it. */
export function lineErrors(line: CartLine, all: CartLine[]): LineErrors {
  const e: LineErrors = {};
  const index = all.findIndex((l) => l.id === line.id);

  if (line.device.kind === "byod") {
    const imei = line.device.imei ?? "";
    if (!imei) {
      e.imei = "Enter the phone’s IMEI so we can check it works on Punch.";
    } else {
      const r = checkImei(imei);
      if (!r.ok) e.imei = r.error;
      else if (!r.compatible) e.imei = r.reason;
      else {
        const earlier = all.findIndex(
          (o, i) => i < index && o.device.kind === "byod" && o.device.imei === r.imei,
        );
        if (earlier >= 0) e.imei = `That IMEI is already on line ${pad2(earlier + 1)}. Each line needs its own phone.`;
        else if (line.sim === "esim" && !r.esim) e.sim = "This phone doesn’t support eSIM. Choose a physical SIM.";
      }
    }
  } else {
    const phone = phoneById(line.device.phoneId);
    if (phone && !phone.esim && line.sim === "esim") e.sim = `${phone.model} needs a physical SIM.`;
  }

  if (line.number.kind === "new") {
    const ac = line.number.areaCode ?? "";
    if (ac && !/^[2-9]\d{2}$/.test(ac)) e.areaCode = "Area codes are 3 digits and don’t start with 0 or 1.";
  } else {
    const n = line.number;
    if (!isPhone(n.phone)) e.portPhone = "Enter the 10-digit number you’re bringing over.";
    if (!n.carrier) e.carrier = "Choose your current carrier.";
    if ((n.account ?? "").trim().length < 4) e.account = "Enter the account number from your current carrier.";
    if (!/^\d{4,10}$/.test(n.pin ?? "")) e.pin = "Enter the 4–10 digit transfer PIN from your current carrier.";
  }
  return e;
}

/** A Luhn-valid, compatible, eSIM-capable test IMEI that no other line is using, so the demo never dead-ends. */
function testImei(taken: string[]): string {
  if (!taken.includes(DEMO_INPUTS.imei)) return DEMO_INPUTS.imei;
  const head = DEMO_INPUTS.imei.slice(0, 10);
  const tail = Number(DEMO_INPUTS.imei.slice(10, 14));
  for (let i = 1; i < 400; i++) {
    const body = head + String((tail + i * 37) % 10000).padStart(4, "0");
    const check = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => luhn(body + d));
    if (check === undefined) continue;
    const candidate = body + check;
    const r = checkImei(candidate);
    if (r.ok && r.compatible && r.esim && !taken.includes(candidate)) return candidate;
  }
  return DEMO_INPUTS.imei;
}

export function LineEditor({
  line,
  index,
  all,
  showErrors,
  onRemove,
}: {
  line: CartLine;
  index: number;
  all: CartLine[];
  /** True once the person has tried to continue: reveal every problem. */
  showErrors: boolean;
  onRemove?: (line: CartLine) => void;
}) {
  const uid = useId();
  const { updateLine, byodImei } = useStore();
  const timer = useRef<number | undefined>(undefined);
  // Remember the details of whichever number option isn’t selected, so toggling doesn’t wipe them.
  const parked = useRef<{ new?: LineNumber; port?: LineNumber }>({});

  const total = all.length;
  const plan = planById(line.planId) ?? PLANS[0];
  const errors = lineErrors(line, all);
  const no = pad2(index + 1);

  const byod = line.device.kind === "byod";
  const imei = line.device.kind === "byod" ? (line.device.imei ?? "") : "";
  const phone = line.device.kind === "phone" ? phoneById(line.device.phoneId) : undefined;
  const phoneHex =
    line.device.kind === "phone" && phone
      ? (phone.colors.find((c) => c.name === (line.device as { color: string }).color)?.hex ?? phone.colors[0].hex)
      : undefined;

  const [checked, setChecked] = useState(() => imei.length === 15);
  const [checking, setChecking] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<ErrorKey, boolean>>>({});
  const revealed = (checked || showErrors) && !checking;

  const verdict = byod && imei.length === 15 ? checkImei(imei) : null;
  const compatible = verdict?.ok && verdict.compatible ? verdict : null;
  const byodNoEsim = Boolean(revealed && compatible && !compatible.esim);
  const phoneNoEsim = Boolean(phone && !phone.esim);
  const esimBlocked = byodNoEsim || phoneNoEsim;

  useEffect(() => {
    if (esimBlocked && line.sim === "esim") updateLine(line.id, { sim: "psim" });
  }, [esimBlocked, line.id, line.sim, updateLine]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // A phone checked elsewhere (Bring your phone) fills the first BYOD line that has no IMEI yet,
  // unless another line already carries it. Once per mount.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current) return;
    prefilled.current = true;
    if (!byodImei || line.device.kind !== "byod" || line.device.imei) return;
    const first = all.find((l) => l.device.kind === "byod" && !l.device.imei);
    if (first?.id !== line.id) return;
    if (all.some((l) => l.device.kind === "byod" && l.device.imei === byodImei)) return;
    setImei(byodImei);
  }, []);

  const show = (k: ErrorKey) => (showErrors || touched[k] ? errors[k] : undefined);
  const touch = (k: ErrorKey) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));

  function runCheck(value: string) {
    window.clearTimeout(timer.current);
    if (!checkImei(value).ok) {
      setChecking(false);
      setChecked(true);
      return;
    }
    setChecking(true);
    // Simulated lookup latency, so the verdict reads as a check rather than a toggle.
    timer.current = window.setTimeout(() => {
      setChecking(false);
      setChecked(true);
    }, 600);
  }

  function setImei(raw: string) {
    const d = digits(raw).slice(0, 15);
    updateLine(line.id, { device: { kind: "byod", imei: d || undefined } });
    setChecked(false);
    if (d.length === 15) runCheck(d);
  }

  function fillTestImei() {
    const taken = all
      .filter((l) => l.id !== line.id && l.device.kind === "byod" && l.device.imei)
      .map((l) => (l.device as { imei: string }).imei);
    setImei(testImei(taken));
  }

  function chooseNumber(kind: LineNumber["kind"]) {
    if (line.number.kind === kind) return;
    parked.current[line.number.kind] = line.number;
    const restore = parked.current[kind];
    updateLine(line.id, { number: restore ?? (kind === "new" ? { kind: "new" } : { kind: "port", phone: "" }) });
  }

  function patchPort(patch: Partial<Omit<PortNumber, "kind">>) {
    if (line.number.kind !== "port") return;
    updateLine(line.id, { number: { ...line.number, ...patch } });
  }

  const imeiError = !checking && (showErrors || checked || touched.imei) ? errors.imei : undefined;

  return (
    <section className={styles.line} aria-labelledby={`${uid}-h`}>
      <header className={styles.head}>
        <div className={styles.headText}>
          <p className="eyebrow">Line {no}</p>
          <h3 id={`${uid}-h`} className={styles.title}>
            {plan.name}
          </h3>
        </div>
        <p className={styles.headPrice}>
          <span className="num">{money(linePrice(plan, total))}</span>
          <span className={styles.headUnit}>/mo</span>
        </p>
        <button
          type="button"
          className={`btn btn--quiet btn--sm ${styles.remove}`}
          onClick={() => onRemove?.(line)}
          aria-label={`Remove line ${no}`}
        >
          <Icon name="x" size={16} />
          <span className={styles.removeText}>Remove</span>
        </button>
      </header>

      {/* Plan */}
      <div className={styles.row}>
        <p id={`${uid}-plan-l`} className={`eyebrow ${styles.rowLabel}`}>
          Plan
        </p>
        <div className={styles.plans} role="radiogroup" aria-labelledby={`${uid}-plan-l`}>
          {PLANS.map((p) => (
            <label key={p.id} className={`choice ${styles.planChoice}`}>
              <input
                type="radio"
                name={`${uid}-plan`}
                value={p.id}
                checked={line.planId === p.id}
                onChange={() => updateLine(line.id, { planId: p.id })}
              />
              <span className="choice__title">{p.name}</span>
              <span className="choice__meta">
                <span className="num">{money(linePrice(p, total))}</span>/mo · {p.data}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Device */}
      <div className={styles.row}>
        <p className={`eyebrow ${styles.rowLabel}`}>Device</p>
        <div className={styles.rowBody}>
          {byod ? (
            <>
              <Field
                id={`${uid}-imei`}
                label="IMEI of the phone you’re bringing"
                error={imeiError}
                hint={
                  <>
                    Dial <span className="mono">*#06#</span> to see it, or{" "}
                    <button type="button" className={styles.textBtn} onClick={fillTestImei}>
                      use a test IMEI
                    </button>
                    .
                  </>
                }
              >
                {(a) => (
                  <div className="inline-form">
                    <input
                      {...a}
                      className="input input--mono"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="15 digits"
                      value={formatImei(imei)}
                      onChange={(e) => setImei(e.target.value)}
                      onBlur={() => imei && touch("imei")}
                    />
                    <button
                      type="button"
                      className="btn btn--quiet"
                      onClick={() => runCheck(imei)}
                      disabled={checking || !imei}
                      aria-busy={checking || undefined}
                    >
                      {checking ? "Checking" : "Check"}
                    </button>
                  </div>
                )}
              </Field>
              <div aria-live="polite" className={styles.verdictSlot}>
                {revealed && compatible ? (
                  <div className={`${styles.verdict} rise`}>
                    <span className="badge badge--ok">
                      <span className="dot" /> Works on Punch
                    </span>
                    <ul role="list" className={styles.verdictList}>
                      <li data-on={compatible.fiveG}>
                        <Icon name={compatible.fiveG ? "check" : "minus"} size={14} />
                        {compatible.fiveG ? "5G ready" : "4G LTE"}
                      </li>
                      <li data-on="true">
                        <Icon name="check" size={14} />
                        HD Voice
                      </li>
                      <li data-on={compatible.esim}>
                        <Icon name={compatible.esim ? "check" : "minus"} size={14} />
                        {compatible.esim ? "eSIM" : "Physical SIM only"}
                      </li>
                    </ul>
                  </div>
                ) : null}
              </div>
              <p className={styles.aside}>
                Want a new phone instead?{" "}
                <Link href={`/phones?line=${line.id}`} className={styles.inlineLink}>
                  Shop phones
                </Link>
              </p>
            </>
          ) : phone && line.device.kind === "phone" ? (
            <>
              <div className={styles.phone}>
                <span className={styles.phoneThumb}>
                  <DeviceSwatch brand={phone.brand} hex={phoneHex ?? phone.colors[0].hex} />
                </span>
                <div className={styles.phoneText}>
                  <p className={styles.phoneName}>{phone.model}</p>
                  <p className={styles.phoneMeta}>
                    {line.device.color} · {line.device.storage} ·{" "}
                    <span className="num">{money(phone.price)}</span> one-time
                  </p>
                </div>
                <Link
                  href={`/phones?line=${line.id}`}
                  className="link small"
                  aria-label={`Change the phone on line ${no}`}
                >
                  Change
                </Link>
              </div>
              <p className={styles.aside}>
                <button
                  type="button"
                  className={styles.textBtn}
                  onClick={() => {
                    setChecked(false);
                    updateLine(line.id, { device: { kind: "byod" } });
                  }}
                >
                  Use my own phone instead
                </button>
              </p>
            </>
          ) : null}
        </div>
      </div>

      {/* SIM */}
      <div className={styles.row}>
        <p id={`${uid}-sim-l`} className={`eyebrow ${styles.rowLabel}`}>
          SIM
        </p>
        <div className={styles.rowBody}>
          <div
            className={styles.pair}
            role="radiogroup"
            aria-labelledby={`${uid}-sim-l`}
            aria-describedby={esimBlocked ? `${uid}-sim-why` : undefined}
          >
            <label className="choice">
              <input
                type="radio"
                name={`${uid}-sim`}
                value="esim"
                checked={line.sim === "esim"}
                disabled={esimBlocked}
                onChange={() => updateLine(line.id, { sim: "esim" })}
              />
              <span className="choice__title">eSIM</span>
              <span className="choice__meta">Download it in minutes. Nothing to mail.</span>
            </label>
            <label className="choice">
              <input
                type="radio"
                name={`${uid}-sim`}
                value="psim"
                checked={line.sim === "psim"}
                onChange={() => updateLine(line.id, { sim: "psim" })}
              />
              <span className="choice__title">Physical SIM</span>
              <span className="choice__meta">Ships free by mail.</span>
            </label>
          </div>
          {esimBlocked ? (
            <p id={`${uid}-sim-why`} className="field__hint">
              {phoneNoEsim && phone
                ? `eSIM isn’t available: the ${phone.model} uses a physical SIM, so we’ll ship one.`
                : "eSIM isn’t available: the IMEI check says this phone needs a physical SIM."}
            </p>
          ) : null}
          {showErrors && errors.sim ? <p className="field__error">{errors.sim}</p> : null}
        </div>
      </div>

      {/* Number */}
      <div className={styles.row}>
        <p id={`${uid}-num-l`} className={`eyebrow ${styles.rowLabel}`}>
          Number
        </p>
        <div className={styles.rowBody}>
          <div className={styles.pair} role="radiogroup" aria-labelledby={`${uid}-num-l`}>
            <label className="choice">
              <input
                type="radio"
                name={`${uid}-num`}
                value="new"
                checked={line.number.kind === "new"}
                onChange={() => chooseNumber("new")}
              />
              <span className="choice__title">New number</span>
              <span className="choice__meta">Pick an area code if you like.</span>
            </label>
            <label className="choice">
              <input
                type="radio"
                name={`${uid}-num`}
                value="port"
                checked={line.number.kind === "port"}
                onChange={() => chooseNumber("port")}
              />
              <span className="choice__title">Transfer my number</span>
              <span className="choice__meta">Keep the number you have now.</span>
            </label>
          </div>

          {line.number.kind === "new" ? (
            <Field
              id={`${uid}-ac`}
              label="Area code (optional)"
              hint="We’ll match it when a number is available there."
              error={show("areaCode")}
              className={styles.areaCode}
            >
              {(a) => (
                <input
                  {...a}
                  className="input input--mono"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 301"
                  maxLength={3}
                  value={line.number.kind === "new" ? (line.number.areaCode ?? "") : ""}
                  onChange={(e) =>
                    updateLine(line.id, {
                      number: { kind: "new", areaCode: digits(e.target.value).slice(0, 3) || undefined },
                    })
                  }
                  onBlur={() => touch("areaCode")}
                />
              )}
            </Field>
          ) : (
            <div className={`rise ${styles.port}`}>
              <div className="form-row">
                <Field id={`${uid}-pn`} label="Number to transfer" error={show("portPhone")}>
                  {(a) => (
                    <input
                      {...a}
                      className="input input--mono"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      placeholder="(301) 555-0142"
                      value={formatPhone(line.number.kind === "port" ? line.number.phone : "")}
                      onChange={(e) => patchPort({ phone: digits(e.target.value).slice(0, 10) })}
                      onBlur={() => touch("portPhone")}
                    />
                  )}
                </Field>
                <Field id={`${uid}-carrier`} label="Current carrier" error={show("carrier")}>
                  {(a) => (
                    <select
                      {...a}
                      className="select"
                      value={line.number.kind === "port" ? (line.number.carrier ?? "") : ""}
                      onChange={(e) => patchPort({ carrier: e.target.value || undefined })}
                      onBlur={() => touch("carrier")}
                    >
                      <option value="">Choose…</option>
                      {CARRIERS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field
                  id={`${uid}-acct`}
                  label="Account number"
                  hint="On your current carrier’s bill or app."
                  error={show("account")}
                >
                  {(a) => (
                    <input
                      {...a}
                      className="input input--mono"
                      autoComplete="off"
                      value={line.number.kind === "port" ? (line.number.account ?? "") : ""}
                      onChange={(e) => patchPort({ account: e.target.value.replace(/\s+/g, "").slice(0, 20) })}
                      onBlur={() => touch("account")}
                    />
                  )}
                </Field>
                <Field
                  id={`${uid}-pin`}
                  label="Transfer PIN"
                  hint="Ask your current carrier for a number transfer PIN."
                  error={show("pin")}
                >
                  {(a) => (
                    <input
                      {...a}
                      className="input input--mono"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={10}
                      value={line.number.kind === "port" ? (line.number.pin ?? "") : ""}
                      onChange={(e) => patchPort({ pin: digits(e.target.value).slice(0, 10) })}
                      onBlur={() => touch("pin")}
                    />
                  )}
                </Field>
              </div>
              <p className={`notice ${styles.portNote}`}>
                Don’t cancel your current service. The transfer does that for you once the new SIM is active.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
