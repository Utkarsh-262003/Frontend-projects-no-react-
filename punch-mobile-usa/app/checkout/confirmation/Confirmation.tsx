"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DeviceSwatch } from "@/components/commerce/DeviceSwatch";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { linePrice, phoneById, planById } from "@/lib/data";
import { fmtDate, money, useStore, WEB_AGENT, type CartLine, type Order } from "@/lib/store";
import { formatPhone } from "@/lib/validate";
import { EsimQr } from "./EsimQr";
import styles from "./confirmation.module.css";

const pad2 = (n: number) => String(n).padStart(2, "0");
const DEMO_SMDP = "demo.punchmobile.invalid";

/** Shown while the store hydrates, and as the Suspense fallback. */
export function ConfirmationShell() {
  return (
    <>
      <PageHead crumb="Order confirmation" title="Your order." />
      <section className="section--tight">
        <div className="wrap">
          <div className={styles.skeleton} aria-busy="true">
            <span className="sr-only">Loading your order…</span>
            <span className={styles.skelBlock} />
            <span className={styles.skelBlock} />
          </div>
        </div>
      </section>
    </>
  );
}

export function Confirmation() {
  const params = useSearchParams();
  const id = params.get("order");
  const { orders, hydrated } = useStore();

  if (!hydrated) return <ConfirmationShell />;
  const order = id ? orders.find((o) => o.id === id) : undefined;
  if (!order) return <NotFound id={id} latest={orders[0]} />;
  return <OrderView order={order} />;
}

/* ── Found ──────────────────────────────────────────────── */
function OrderView({ order }: { order: Order }) {
  const c = order.customer;
  const ships = order.lines.some((l) => l.sim === "psim" || l.device.kind === "phone");
  const credited = order.agentId && order.agentId !== WEB_AGENT ? order.agentId : null;

  return (
    <>
      <PageHead
        crumb="Order confirmation"
        title="Order received."
        lede={`Thanks${c.firstName ? `, ${c.firstName}` : ""}. Here’s what happens next for each line on your order.`}
        aside={<OrderStub order={order} />}
      />

      <section className="section--tight">
        <div className="wrap">
          <p className={`notice ${styles.notice}`}>
            <Icon name="shield" size={18} />
            <span>
              <strong>Preview</strong> — no card was charged, no email was sent, and nothing left this browser.
            </span>
          </p>

          <div className={styles.layout}>
            <div className={styles.main}>
              <div className={styles.mainHead}>
                <p className="eyebrow">
                  {order.lines.length} {order.lines.length === 1 ? "line" : "lines"}
                </p>
                <h2 className="h2">Next steps.</h2>
              </div>
              <ol role="list" className={styles.lines}>
                {order.lines.map((l, i) => (
                  <LineSteps key={l.id} order={order} line={l} index={i} />
                ))}
              </ol>
            </div>

            <aside className={styles.aside}>
              <section className={styles.receipt} aria-labelledby="order-details">
                <h2 id="order-details" className={styles.receiptTitle}>
                  Order details
                </h2>
                <dl className={styles.kv}>
                  <div>
                    <dt>Monthly total</dt>
                    <dd>{money(order.totals.monthly)}/mo</dd>
                  </div>
                  {order.totals.discount > 0 ? (
                    <div>
                      <dt>Multi-line discount</dt>
                      <dd className={styles.saving}>−{money(order.totals.discount)}/mo</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Devices</dt>
                    <dd>{money(order.totals.devices)}</dd>
                  </div>
                  <div>
                    <dt>Shipping</dt>
                    <dd>{order.totals.shipping === 0 ? "Free" : money(order.totals.shipping)}</dd>
                  </div>
                  <div className={styles.kvTotal}>
                    <dt>Paid today</dt>
                    <dd>{money(order.totals.dueToday)}</dd>
                  </div>
                </dl>

                <div className={styles.block}>
                  <p className="eyebrow">{ships ? "Shipping to" : "Account address"}</p>
                  <address className={styles.address}>
                    {c.firstName} {c.lastName}
                    <br />
                    {c.address}
                    <br />
                    {c.city}, {c.state} {c.zip}
                  </address>
                  {c.email ? <p className={styles.email}>{c.email}</p> : null}
                </div>

                <div className={styles.block}>
                  <p className="eyebrow">Credited to</p>
                  <p className={styles.credit}>
                    {credited ? (
                      <>
                        Agent <b className="mono">{credited}</b>
                      </>
                    ) : (
                      "Website"
                    )}
                  </p>
                </div>
              </section>

              <div className={styles.links}>
                <Link href="/account" className="btn btn--solid btn--block">
                  Go to my account <Icon name="arrow" className="arrow" />
                </Link>
                <Link href="/activate" className="btn btn--quiet btn--block">
                  Activate a SIM
                </Link>
                <Link href="/plans" className="link small">
                  Back to plans
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

function OrderStub({ order }: { order: Order }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the number is on screen to copy by hand */
    }
  }

  return (
    <div className={styles.stub}>
      <p className="eyebrow">Order number</p>
      <p className={styles.orderId}>{order.id}</p>
      <button type="button" className={`btn btn--quiet btn--sm ${styles.copy}`} onClick={copy}>
        <Icon name={copied ? "check" : "copy"} size={16} />
        <span aria-live="polite">{copied ? "Copied" : "Copy number"}</span>
      </button>
      <dl className={styles.stubMeta}>
        <div>
          <dt className="eyebrow">Placed</dt>
          <dd>{fmtDate(order.createdAt)}</dd>
        </div>
        <div>
          <dt className="eyebrow">Status</dt>
          <dd>
            <span className="badge badge--ok">
              <span className="dot" /> {order.status}
            </span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

type NextStep = { key: string; title: string; body: ReactNode; extra?: ReactNode };

function LineSteps({ order, line, index }: { order: Order; line: CartLine; index: number }) {
  const plan = planById(line.planId);
  const phone = line.device.kind === "phone" ? phoneById(line.device.phoneId) : undefined;
  const device = line.device.kind === "phone" ? line.device : null;
  const hex = phone && device ? (phone.colors.find((c) => c.name === device.color)?.hex ?? phone.colors[0].hex) : null;
  const no = pad2(index + 1);
  const lpa = `LPA:1$${DEMO_SMDP}$${order.id}-${index + 1}`;

  const steps: NextStep[] = [];

  if (phone && device) {
    steps.push({
      key: "device",
      title: `Your ${phone.model} ships`,
      body: (
        <>
          {device.color}, {device.storage}, set up for our network. Tracking comes by email.
        </>
      ),
    });
  }

  if (line.sim === "esim") {
    steps.push({
      key: "sim",
      title: "Install your eSIM",
      body: phone
        ? "When your phone arrives, connect to Wi-Fi, open Settings, choose Add eSIM, and scan this code."
        : "On the phone you’re bringing, connect to Wi-Fi, open Settings, choose Add eSIM, and scan this code.",
      extra: (
        <div className={styles.esim}>
          <EsimQr value={lpa} label={`Demo eSIM QR code for line ${no}`} />
          <div className={styles.esimInfo}>
            <span className="badge">Demo code</span>
            <p className={styles.esimNote}>Not a real eSIM profile. A live order would show a working code here.</p>
            <dl className={styles.manual}>
              <div>
                <dt>SM-DP+ address</dt>
                <dd>{DEMO_SMDP}</dd>
              </div>
              <div>
                <dt>Activation code</dt>
                <dd>
                  {order.id}-{index + 1}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ),
    });
  } else {
    steps.push({
      key: "sim",
      title: "Your SIM ships",
      body: (
        <>
          We’ll email tracking when your SIM ships. When it arrives, pop it in and{" "}
          <Link href="/activate" className={styles.inlineLink}>
            activate it
          </Link>
          .
        </>
      ),
    });
  }

  if (line.number.kind === "port") {
    steps.push({
      key: "number",
      title: "Number transfer",
      body: (
        <>
          Your number transfer starts when the SIM is activated.{" "}
          {line.number.phone ? (
            <>
              <span className="mono">{formatPhone(line.number.phone)}</span>
              {line.number.carrier ? ` from ${line.number.carrier}` : ""}.{" "}
            </>
          ) : null}
          Keep your current service on until it completes.
        </>
      ),
    });
  } else {
    steps.push({
      key: "number",
      title: "Your new number",
      body: line.number.areaCode
        ? `Assigned when the line activates, in area code ${line.number.areaCode} when one is available.`
        : "Assigned when the line activates.",
    });
  }

  return (
    <li className={styles.line}>
      <header className={styles.lineHead}>
        <div className={styles.lineName}>
          <span className="eyebrow">Line {no}</span>
          <h3 className={styles.lineTitle}>{plan?.name ?? "Plan"}</h3>
        </div>
        <p className={styles.linePrice}>
          {plan ? money(linePrice(plan, order.lines.length)) : "—"}
          <span className={styles.unit}>/mo</span>
        </p>
        <p className={styles.lineMeta}>
          {phone && hex ? (
            <span className={styles.thumb} aria-hidden="true">
              <DeviceSwatch brand={phone.brand} hex={hex} />
            </span>
          ) : null}
          {phone ? phone.model : "Your phone"} · {line.sim === "esim" ? "eSIM" : "Physical SIM"} ·{" "}
          {line.number.kind === "port" ? "Transfer" : "New number"}
        </p>
      </header>
      <ol role="list" className={styles.steps}>
        {steps.map((s, i) => (
          <li key={s.key} className={styles.step}>
            <span className={styles.stepNo}>{String.fromCharCode(97 + i)}</span>
            <div className={styles.stepBody}>
              <h4 className={styles.stepTitle}>{s.title}</h4>
              <p className={styles.stepText}>{s.body}</p>
              {s.extra}
            </div>
          </li>
        ))}
      </ol>
    </li>
  );
}

/* ── Not found ──────────────────────────────────────────── */
function NotFound({ id, latest }: { id: string | null; latest?: Order }) {
  return (
    <>
      <PageHead
        crumb="Order confirmation"
        title="We can’t find that order."
        lede="Orders in this preview are kept in the browser they were placed in. If it was placed on another device, or the demo data was reset, it won’t show here."
      />
      <section className="section--tight">
        <div className="wrap">
          <div className={styles.missing}>
            {id ? (
              <p className={styles.missingId}>
                <span className="eyebrow">Looked for</span>
                <span className="mono">{id}</span>
              </p>
            ) : null}
            {latest ? (
              <p>
                The most recent order in this browser is{" "}
                <Link href={`/checkout/confirmation?order=${encodeURIComponent(latest.id)}`} className="mono">
                  {latest.id}
                </Link>
                , placed {fmtDate(latest.createdAt)}.
              </p>
            ) : null}
            <div className={styles.missingLinks}>
              <Link href="/plans" className="btn btn--solid">
                See plans <Icon name="arrow" className="arrow" />
              </Link>
              <Link href="/account" className="link">
                My account
              </Link>
              <Link href="/activate" className="link">
                Activate a SIM
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
