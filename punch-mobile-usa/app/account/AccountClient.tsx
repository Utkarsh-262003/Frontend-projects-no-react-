"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/programs/EmptyState";
import { Field, fieldAria, focusFirstInvalid } from "@/components/programs/Field";
import { Pending } from "@/components/programs/Pending";
import { RuledList } from "@/components/programs/RuledList";
import { Switch } from "@/components/programs/Switch";
import { TextButton } from "@/components/programs/TextButton";
import { PLANS, planById, type Plan } from "@/lib/data";
import { fmtDate, money, useStore, WEB_AGENT, type Activation, type Order } from "@/lib/store";
import { digits, formatPhone, isPhone } from "@/lib/validate";
import { hash } from "@/lib/zip";
import styles from "./account.module.css";

const DEMO = { phone: "3015550142", pin: "1234" };
const AUTO_KEY = "punch:autorefill";
const DAY = 86_400_000;
const CYCLE = 30;

export function AccountClient() {
  const { hydrated, session } = useStore();

  if (!hydrated) {
    return (
      <>
        <PageHead crumb="My account" title="My account." />
        <Pending label="Loading your account" />
      </>
    );
  }

  return session ? <Dashboard phone={session.phone} name={session.name} /> : <SignIn />;
}

/* ───────────────────────── Sign in ───────────────────────── */

function nameForPhone(phone: string, orders: Order[]): string {
  const o = orders.find((x) => digits(x.customer.phone) === phone);
  return o?.customer.firstName.trim() ?? "";
}

function SignIn() {
  const { signIn, activations, orders } = useStore();
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  // Prefer a number activated in this browser, so the dashboard shows the real plan.
  const demoPhone = activations[0]?.phone ?? DEMO.phone;

  const errors: { phone?: string; pin?: string } = {};
  if (tried) {
    if (!digits(phone)) errors.phone = "Enter your Punch number.";
    else if (!isPhone(phone)) errors.phone = "Enter all 10 digits, area code first.";
    if (!pin) errors.pin = "Enter your 4-digit account PIN.";
    else if (!/^\d{4}$/.test(pin)) errors.pin = "Your account PIN is 4 digits.";
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    if (!isPhone(phone) || !/^\d{4}$/.test(pin)) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setBusy(true);
    const d = digits(phone);
    window.setTimeout(() => signIn(d, nameForPhone(d, orders)), 800);
  }

  function fillDemo() {
    setPhone(formatPhone(demoPhone));
    setPin(DEMO.pin);
    submitRef.current?.focus();
  }

  return (
    <>
      <PageHead
        crumb="My account"
        title="Sign in to your line."
        lede="Use your Punch number and 4-digit account PIN to see usage, your renewal date and auto-refill."
      />
      <section className="section--tight">
        <div className={`wrap ${styles.gate}`}>
          <form ref={formRef} className={`panel ${styles.signin}`} noValidate onSubmit={submit} aria-labelledby="signin-h">
            <h2 id="signin-h" className="h3">
              Sign in
            </h2>
            <Field id="acct-phone" label="Punch number" error={errors.phone}>
              <input
                {...fieldAria("acct-phone", errors.phone)}
                className="input input--mono input--xl"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(555) 555-0100"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
              />
            </Field>
            <Field id="acct-pin" label="Account PIN" error={errors.pin}>
              <input
                {...fieldAria("acct-pin", errors.pin)}
                className="input input--mono"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                maxLength={4}
                placeholder="4 digits"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
            </Field>
            <button
              ref={submitRef}
              type="submit"
              className="btn btn--primary btn--lg btn--block"
              disabled={busy}
              aria-busy={busy || undefined}
            >
              {busy ? "Signing in" : "Sign in"}
              {!busy ? <Icon name="arrow" className="arrow" /> : null}
            </button>
            <p className="field__hint">
              No line handy? <TextButton onClick={fillDemo}>Use demo login</TextButton> — fills{" "}
              <span className="mono">{formatPhone(demoPhone)}</span> and PIN <span className="mono">{DEMO.pin}</span>.
            </p>
            <p className="notice">Preview: any 10-digit number with a 4-digit PIN signs in. Nothing leaves this browser.</p>
            <p className="small muted">
              Forgot your PIN?{" "}
              <Link href="/support#contact" className="link">
                Contact support
              </Link>
            </p>
          </form>

          <div className={styles.gateSide}>
            <p className="eyebrow">No sign-in needed</p>
            <h2 className={`h3 ${styles.gateTitle}`}>Most things only need your number.</h2>
            <RuledList
              size="lg"
              items={[
                {
                  title: "Refill or add data",
                  detail: "Pay for next month or top up data with just your Punch number.",
                  href: "/refill",
                },
                {
                  title: "Activate a SIM",
                  detail: "Enter the SIM number from the card, pick a plan, keep or get a number.",
                  href: "/activate",
                },
                {
                  title: "Check your phone",
                  detail: "See if your phone works on Punch, with 5G and eSIM support.",
                  href: "/bring-your-phone",
                },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── Dashboard ───────────────────────── */

type Source =
  | { kind: "activation"; id: string; at: string }
  | { kind: "order"; id: string; at: string }
  | { kind: "sample" };

type Line = {
  plan: Plan;
  source: Source;
  renewal: Date;
  daysLeft: number;
  day: number;
  dataUsed: number;
  hotspotCap: number | null;
  hotspotUsed: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const fmt1 = (n: number) => n.toFixed(1);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The line's plan, renewal and SAMPLE usage — stable for a number, derived with hash(). */
function resolveLine(phone: string, activations: Activation[], orders: Order[]): Line {
  const h = hash(phone);
  let plan: Plan | undefined;
  let source: Source = { kind: "sample" };

  const act = activations.find((a) => digits(a.phone) === phone);
  if (act) {
    plan = planById(act.planId);
    source = { kind: "activation", id: act.id, at: act.createdAt };
  }
  if (!plan) {
    for (const o of orders) {
      const l = o.lines.find((x) => x.number.kind === "port" && digits(x.number.phone) === phone);
      if (l) {
        plan = planById(l.planId);
        source = { kind: "order", id: o.id, at: o.createdAt };
        break;
      }
    }
  }
  if (!plan) {
    plan = PLANS[h % PLANS.length];
    source = { kind: "sample" };
  }

  const today = startOfDay(new Date());
  let renewal: Date;
  if (source.kind === "sample") {
    const dom = 1 + (h % 28);
    renewal = new Date(today.getFullYear(), today.getMonth(), dom);
    if (renewal <= today) renewal = new Date(today.getFullYear(), today.getMonth() + 1, dom);
  } else {
    const start = startOfDay(new Date(source.at));
    const elapsed = Math.max(0, Math.round((today.getTime() - start.getTime()) / DAY));
    renewal = new Date(start);
    renewal.setDate(start.getDate() + (Math.floor(elapsed / CYCLE) + 1) * CYCLE);
  }
  const daysLeft = Math.max(1, Math.round((renewal.getTime() - today.getTime()) / DAY));
  const day = Math.min(CYCLE, Math.max(1, CYCLE - daysLeft + 1));
  const progress = (day - 1) / CYCLE;

  const pace = 0.55 + ((h >>> 5) % 45) / 100;
  const dataUsed =
    plan.dataGb != null
      ? round1(Math.min(plan.dataGb * 0.96, plan.dataGb * progress * pace))
      : round1(progress * (6 + ((h >>> 9) % 40)));
  const capMatch = plan.hotspot.match(/(\d+)\s*GB/);
  const hotspotCap = capMatch ? Number(capMatch[1]) : null;
  const hotspotBase = hotspotCap ?? plan.dataGb ?? 0;
  const hotspotUsed = round1(Math.min(hotspotBase * 0.9, hotspotBase * progress * (0.1 + ((h >>> 13) % 35) / 100)));

  return { plan, source, renewal, daysLeft, day, dataUsed, hotspotCap, hotspotUsed };
}

type Tab = "orders" | "activations" | "refills";
const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "Orders" },
  { id: "activations", label: "Activations" },
  { id: "refills", label: "Refills" },
];

function Credited({ agentId }: { agentId: string }) {
  return agentId === WEB_AGENT ? <span className="muted">Website</span> : <span className="mono">{agentId}</span>;
}

function Dashboard({ phone, name }: { phone: string; name: string }) {
  const { orders, activations, refills, signOut } = useStore();
  const line = useMemo(() => resolveLine(phone, activations, orders), [phone, activations, orders]);
  const [autoRefill, setAutoRefill] = useState(false);
  const [tab, setTab] = useState<Tab>("orders");
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ orders: null, activations: null, refills: null });

  useEffect(() => {
    try {
      setAutoRefill(window.localStorage.getItem(AUTO_KEY) === "true");
    } catch {
      /* storage blocked: stays off */
    }
  }, []);

  function toggleAuto(next: boolean) {
    setAutoRefill(next);
    try {
      window.localStorage.setItem(AUTO_KEY, String(next));
    } catch {
      /* storage blocked: the switch still works for this visit */
    }
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  }

  const { plan, source, renewal, daysLeft, day, dataUsed, hotspotCap, hotspotUsed } = line;
  const capped = plan.dataGb != null;
  const share = capped ? Math.min(1, dataUsed / (plan.dataGb as number)) : 0;
  const left = capped ? round1((plan.dataGb as number) - dataUsed) : 0;
  const first = name.split(/\s+/)[0];
  const counts: Record<Tab, number> = { orders: orders.length, activations: activations.length, refills: refills.length };
  const renewsOn = fmtDate(renewal.toISOString());

  return (
    <>
      <PageHead
        crumb="My account"
        title={first ? `Hi, ${first}.` : "Your line."}
        lede={`Day ${day} of ${CYCLE} on ${plan.name}. Your plan renews on ${renewsOn}.`}
        aside={
          <div className={styles.lineCard}>
            <p className="eyebrow">Punch number</p>
            <p className={styles.lineNo}>{formatPhone(phone)}</p>
            <div className={styles.lineMeta}>
              <span className="badge badge--ok">
                <span className="dot" /> Active
              </span>
              <button type="button" className="btn btn--quiet btn--sm" onClick={signOut}>
                <Icon name="logout" size={16} /> Sign out
              </button>
            </div>
          </div>
        }
      />

      <section className="section--tight" aria-label="Line overview">
        <div className={`wrap ${styles.dash}`}>
          <div className={styles.usage}>
            <div className={styles.usageHead}>
              <h2 className="eyebrow">High-speed data this cycle</h2>
              <span className="eyebrow mono">
                Day {day}/{CYCLE}
              </span>
            </div>

            <p className={styles.readout}>
              <span className={styles.big}>{fmt1(dataUsed)}</span>
              <span className={styles.unit}>GB used</span>
            </p>
            <p className={styles.of}>
              {capped ? (
                <>
                  of {plan.data} on {plan.name} · <b>{fmt1(left)} GB left</b>
                </>
              ) : (
                <>No high-speed data cap on {plan.name}.</>
              )}
            </p>

            {capped ? (
              <div className={styles.meterBlock}>
                <div
                  className={`meter ${styles.meterLg}`}
                  data-level={share >= 0.85 ? "high" : undefined}
                  role="meter"
                  aria-label="High-speed data used"
                  aria-valuemin={0}
                  aria-valuemax={plan.dataGb as number}
                  aria-valuenow={dataUsed}
                  aria-valuetext={`${fmt1(dataUsed)} of ${plan.data} used`}
                >
                  <span style={{ transform: `scaleX(${share})` }} />
                </div>
                <div className={styles.scale} aria-hidden="true">
                  <span>0</span>
                  <span>{(plan.dataGb as number) / 2}</span>
                  <span>{plan.data}</span>
                </div>
              </div>
            ) : null}

            <dl className={styles.stats}>
              <div>
                <dt>Hotspot used</dt>
                <dd>
                  <span className={styles.statNum}>{fmt1(hotspotUsed)}</span>
                  <span className={styles.statUnit}>{hotspotCap ? `of ${hotspotCap} GB` : "GB, from plan data"}</span>
                  {hotspotCap ? (
                    <span className={`meter ${styles.meterSm}`} aria-hidden="true">
                      <span style={{ transform: `scaleX(${Math.min(1, hotspotUsed / hotspotCap)})` }} />
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt>Renews in</dt>
                <dd>
                  <span className={styles.statNum}>{daysLeft}</span>
                  <span className={styles.statUnit}>{daysLeft === 1 ? "day" : "days"} · {renewsOn}</span>
                </dd>
              </div>
              <div>
                <dt>Talk &amp; text</dt>
                <dd>
                  <span className={styles.statText}>Unlimited</span>
                  <span className={styles.statUnit}>Nationwide, every plan</span>
                </dd>
              </div>
            </dl>

            <p className="notice">
              <span>
                <strong>Sample usage.</strong> Data, hotspot and renewal figures are generated for this preview from
                your number. Live usage comes from the network once it’s connected.
              </span>
            </p>
          </div>

          <aside className={`panel ${styles.plan}`} aria-labelledby="plan-h">
            <div className={styles.planTop}>
              <h2 id="plan-h" className="eyebrow">
                Your plan
              </h2>
              <span className="eyebrow mono">No. {plan.no}</span>
            </div>
            <p className={styles.planName}>{plan.name}</p>
            <p className={styles.planPrice}>
              <span className={styles.dollar}>$</span>
              {plan.price}
              <span className={styles.per}>/mo</span>
            </p>
            <p className="small muted">{plan.tagline}</p>
            <dl className={`kv ${styles.planKv}`}>
              <dt>High-speed data</dt>
              <dd>{plan.data}</dd>
              <dt>Hotspot</dt>
              <dd>{plan.hotspot}</dd>
              <dt>Renews</dt>
              <dd>{renewsOn}</dd>
              <dt>Plan from</dt>
              <dd>
                {source.kind === "sample" ? (
                  "Sample for this number"
                ) : (
                  <span className="mono">{source.id}</span>
                )}
              </dd>
            </dl>
            <div className={styles.planActions}>
              <Link href="/refill" className="btn btn--primary btn--block">
                Refill or add data <Icon name="arrow" className="arrow" />
              </Link>
              <Link href="/plans" className="btn btn--quiet btn--block">
                Change plan
              </Link>
            </div>
            <hr className="rule" />
            <Switch
              id="auto-refill"
              checked={autoRefill}
              onChange={toggleAuto}
              label="Auto-refill"
              description={
                autoRefill
                  ? `On. Your plan renews by itself on ${renewsOn}.`
                  : `Off. Refill by ${renewsOn} to keep your plan running.`
              }
            />
          </aside>
        </div>
      </section>

      <section className="section--tight on-paper-2" aria-labelledby="activity-h">
        <div className="wrap">
          <div className={styles.activityHead}>
            <div>
              <p className="eyebrow">Saved in this browser</p>
              <h2 id="activity-h" className={`h2 ${styles.activityTitle}`}>
                Your activity in this browser
              </h2>
            </div>
            <div className="seg" role="tablist" aria-label="Activity type">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  className="seg__btn"
                  onClick={() => setTab(t.id)}
                  onKeyDown={onTabKey}
                >
                  {t.label} <span className="mono">{counts[t.id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div role="tabpanel" id="panel-orders" aria-labelledby="tab-orders" hidden={tab !== "orders"} tabIndex={0}>
            {orders.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Placed</th>
                      <th scope="col" className="r">
                        Lines
                      </th>
                      <th scope="col" className="r">
                        Monthly
                      </th>
                      <th scope="col" className="r">
                        Paid today
                      </th>
                      <th scope="col">Credited to</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="mono">{o.id}</td>
                        <td>{fmtDate(o.createdAt)}</td>
                        <td className="r">{o.totals.lines}</td>
                        <td className="r mono">{money(o.totals.monthly)}/mo</td>
                        <td className="r mono">{money(o.totals.dueToday)}</td>
                        <td>
                          <Credited agentId={o.agentId} />
                        </td>
                        <td>
                          <span className={`badge ${o.status === "Active" ? "badge--ok" : ""}`}>
                            <span className="dot" /> {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.emptyWrap}>
                <EmptyState
                  title="No orders from this browser yet."
                  actions={
                    <Link href="/plans" className="btn btn--solid btn--sm">
                      See plans <Icon name="arrow" className="arrow" size={16} />
                    </Link>
                  }
                >
                  Orders you place at checkout appear here with their status and who they were credited to.
                </EmptyState>
              </div>
            )}
          </div>

          <div
            role="tabpanel"
            id="panel-activations"
            aria-labelledby="tab-activations"
            hidden={tab !== "activations"}
            tabIndex={0}
          >
            {activations.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Activation</th>
                      <th scope="col">Date</th>
                      <th scope="col">Number</th>
                      <th scope="col">Plan</th>
                      <th scope="col">SIM</th>
                      <th scope="col">Number type</th>
                      <th scope="col">Credited to</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activations.map((a) => (
                      <tr key={a.id}>
                        <td className="mono">{a.id}</td>
                        <td>{fmtDate(a.createdAt)}</td>
                        <td className="mono">{formatPhone(a.phone)}</td>
                        <td>{planById(a.planId)?.name ?? a.planId}</td>
                        <td>{a.sim === "esim" ? "eSIM" : "Physical SIM"}</td>
                        <td>{a.ported ? "Transferred" : "New"}</td>
                        <td>
                          <Credited agentId={a.agentId} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.emptyWrap}>
                <EmptyState
                  title="No activations yet."
                  actions={
                    <Link href="/activate" className="btn btn--solid btn--sm">
                      Activate a SIM <Icon name="arrow" className="arrow" size={16} />
                    </Link>
                  }
                >
                  Activate a SIM and the line shows up here — then sign in with its number to see its plan.
                </EmptyState>
              </div>
            )}
          </div>

          <div role="tabpanel" id="panel-refills" aria-labelledby="tab-refills" hidden={tab !== "refills"} tabIndex={0}>
            {refills.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Refill</th>
                      <th scope="col">Date</th>
                      <th scope="col">Number</th>
                      <th scope="col">Items</th>
                      <th scope="col" className="r">
                        Total
                      </th>
                      <th scope="col">Credited to</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refills.map((r) => (
                      <tr key={r.id}>
                        <td className="mono">{r.id}</td>
                        <td>{fmtDate(r.createdAt)}</td>
                        <td className="mono">{formatPhone(r.phone)}</td>
                        <td>{r.items.map((i) => i.label).join(", ") || "—"}</td>
                        <td className="r mono">{money(r.total)}</td>
                        <td>
                          <Credited agentId={r.agentId} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.emptyWrap}>
                <EmptyState
                  title="No refills yet."
                  actions={
                    <Link href="/refill" className="btn btn--solid btn--sm">
                      Refill <Icon name="arrow" className="arrow" size={16} />
                    </Link>
                  }
                >
                  Refills and data top-ups paid in this browser are listed here with their receipt number.
                </EmptyState>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
