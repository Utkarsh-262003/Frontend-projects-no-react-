"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { EmptyState } from "@/components/programs/EmptyState";
import { Field, fieldAria, focusFirstInvalid } from "@/components/programs/Field";
import { Pending } from "@/components/programs/Pending";
import { RuledList } from "@/components/programs/RuledList";
import { TextButton } from "@/components/programs/TextButton";
import { planById } from "@/lib/data";
import {
  fmtDate,
  money,
  normalizeAgentId,
  useStore,
  WEB_AGENT,
  type Activation,
  type Order,
  type Refill,
} from "@/lib/store";
import { formatPhone } from "@/lib/validate";
import styles from "./portal.module.css";

const DEMO_AGENT = { id: "PM-DEMO", pin: "1234", name: "Demo agent" };

const DESTINATIONS = [
  { path: "/", label: "Home" },
  { path: "/plans", label: "Plans" },
  { path: "/phones", label: "Phones" },
  { path: "/activate", label: "Activate" },
];

export function PortalClient() {
  const { hydrated, agentSession } = useStore();

  if (!hydrated) {
    return (
      <>
        <PageHead crumb="Agent portal" title="Agent portal." />
        <Pending label="Loading the agent portal" />
      </>
    );
  }

  return agentSession ? (
    <Portal agentId={agentSession.agentId} name={agentSession.name} />
  ) : (
    <PortalSignIn />
  );
}

/* ───────────────────────── Sign in ───────────────────────── */

function PortalSignIn() {
  const { agentSignIn } = useStore();
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [id, setId] = useState("");
  const [pin, setPin] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors: { id?: string; pin?: string } = {};
  if (tried) {
    const norm = normalizeAgentId(id);
    if (!norm) errors.id = "Enter your Agent ID.";
    else if (norm.replace(/-/g, "").length < 4) errors.id = "Agent IDs look like PM-7K3Q.";
    if (!pin) errors.pin = "Enter your 4-digit PIN.";
    else if (!/^\d{4}$/.test(pin)) errors.pin = "Your PIN is 4 digits.";
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    const norm = normalizeAgentId(id);
    if (!norm || norm.replace(/-/g, "").length < 4 || !/^\d{4}$/.test(pin)) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      agentSignIn(norm, norm === DEMO_AGENT.id ? DEMO_AGENT.name : "");
    }, 800);
  }

  function fillDemo() {
    setId(DEMO_AGENT.id);
    setPin(DEMO_AGENT.pin);
    submitRef.current?.focus();
  }

  return (
    <>
      <PageHead
        crumb="Agent portal"
        title="Agent portal."
        lede="Sign in with your Agent ID and PIN to see every order, activation and refill credited to you."
      />
      <section className="section--tight">
        <div className={`wrap ${styles.gate}`}>
          <form ref={formRef} className={`panel ${styles.signin}`} noValidate onSubmit={submit} aria-labelledby="ag-signin-h">
            <h2 id="ag-signin-h" className="h3">
              Sign in
            </h2>
            <Field id="ag-id" label="Agent ID" error={errors.id}>
              <input
                {...fieldAria("ag-id", errors.id)}
                className="input input--mono input--xl"
                autoComplete="username"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="PM-7K3Q"
                value={id}
                onChange={(e) => setId(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 16))}
              />
            </Field>
            <Field id="ag-pin" label="PIN" error={errors.pin}>
              <input
                {...fieldAria("ag-pin", errors.pin)}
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
              Trying it out? <TextButton onClick={fillDemo}>Use demo agent</TextButton> — fills{" "}
              <span className="mono">{DEMO_AGENT.id}</span> and PIN <span className="mono">{DEMO_AGENT.pin}</span>.
            </p>
            <p className="notice">Preview: any Agent ID with a 4-digit PIN signs in. Figures come from this browser only.</p>
          </form>

          <div className={styles.gateSide}>
            <p className="eyebrow">In the portal</p>
            <h2 className={`h3 ${styles.gateTitle}`}>Everything credited to your ID, in one place.</h2>
            <RuledList
              size="lg"
              items={[
                {
                  title: "Credited sales",
                  detail: "Orders, activations and refills placed through your link or with your Agent ID.",
                },
                {
                  title: "Your referral link",
                  detail: "Point it at any page, copy it, or download it as a QR code.",
                },
                {
                  title: "Assisted sales",
                  detail: "Sign customers up on your own device and have every order credited to you.",
                },
              ]}
            />
            <p className="small muted">
              Not an agent yet?{" "}
              <Link href="/agents#apply" className="link">
                Apply to sell Punch
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── Portal ───────────────────────── */

type Kind = "order" | "activation" | "refill";

type Row = {
  kind: Kind;
  id: string;
  createdAt: string;
  who: string;
  whoSub?: string;
  plan: string;
  amount: string;
  amountSub?: string;
  status: { label: string; ok: boolean };
};

const KIND_LABEL: Record<Kind, string> = { order: "Order", activation: "Activation", refill: "Refill" };

function planSummary(o: Order): string {
  const counts = new Map<string, number>();
  for (const l of o.lines) {
    const name = planById(l.planId)?.name ?? l.planId;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join(", ") || "—";
}

function toRows(orders: Order[], activations: Activation[], refills: Refill[]): Row[] {
  const rows: Row[] = [
    ...orders.map<Row>((o) => ({
      kind: "order",
      id: o.id,
      createdAt: o.createdAt,
      who: `${o.customer.firstName} ${o.customer.lastName}`.trim() || "—",
      whoSub: o.customer.phone ? formatPhone(o.customer.phone) : undefined,
      plan: planSummary(o),
      amount: `${money(o.totals.monthly)}/mo`,
      amountSub: `${money(o.totals.dueToday)} paid today`,
      status: { label: o.status, ok: o.status === "Active" },
    })),
    ...activations.map<Row>((a) => ({
      kind: "activation",
      id: a.id,
      createdAt: a.createdAt,
      who: formatPhone(a.phone),
      whoSub: a.ported ? "Transferred number" : "New number",
      plan: planById(a.planId)?.name ?? a.planId,
      amount: `${money(planById(a.planId)?.price ?? 0)}/mo`,
      status: { label: "Active", ok: true },
    })),
    ...refills.map<Row>((r) => ({
      kind: "refill",
      id: r.id,
      createdAt: r.createdAt,
      who: formatPhone(r.phone),
      plan: r.items.map((i) => i.label).join(", ") || "—",
      amount: money(r.total),
      status: { label: "Paid", ok: true },
    })),
  ];
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function Portal({ agentId, name }: { agentId: string; name: string }) {
  const router = useRouter();
  const { orders, activations, refills, agentSignOut, agentId: browserAgent, setAgentId } = useStore();
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [starting, setStarting] = useState(false);

  const mine = useMemo(
    () => ({
      orders: orders.filter((o) => o.agentId === agentId),
      activations: activations.filter((a) => a.agentId === agentId),
      refills: refills.filter((r) => r.agentId === agentId),
    }),
    [orders, activations, refills, agentId],
  );

  const kpi = useMemo(() => {
    const lines = mine.orders.reduce((n, o) => n + o.totals.lines, 0);
    const mrv =
      mine.orders.reduce((n, o) => n + o.totals.monthly, 0) +
      mine.activations.reduce((n, a) => n + (planById(a.planId)?.price ?? 0), 0);
    const refillValue = mine.refills.reduce((n, r) => n + r.total, 0);
    return { lines, mrv, refillValue };
  }, [mine]);

  const rows = useMemo(() => toRows(mine.orders, mine.activations, mine.refills), [mine]);
  const shown = filter === "all" ? rows : rows.filter((r) => r.kind === filter);
  const crediting = browserAgent === agentId;

  function startSale() {
    setStarting(true);
    setAgentId(agentId);
    router.push("/plans");
  }

  const counts: Record<Kind | "all", number> = {
    all: rows.length,
    order: mine.orders.length,
    activation: mine.activations.length,
    refill: mine.refills.length,
  };

  return (
    <>
      <PageHead
        crumb="Agent portal"
        title="Agent portal."
        lede={
          <>
            {name ? <>Signed in as {name}. </> : null}
            Orders, activations and refills credited to your ID from this browser.
          </>
        }
        aside={
          <div className={styles.idBlock}>
            <p className="eyebrow">Agent ID</p>
            <p className={styles.agentId}>{agentId}</p>
            <div className={styles.idMeta}>
              <span className="badge badge--ok">
                <span className="dot" /> Signed in
              </span>
              <button type="button" className="btn btn--quiet btn--sm" onClick={agentSignOut}>
                <Icon name="logout" size={16} /> Sign out
              </button>
            </div>
          </div>
        }
      />

      <section className="section--tight" aria-label="Summary and tools">
        <div className="wrap">
          <dl className={styles.kpis}>
            <div className={styles.kpiHero}>
              <dt>Monthly recurring value</dt>
              <dd>
                <span className={styles.kpiNum}>
                  {money(kpi.mrv)}
                  <span className={styles.kpiUnit}>/mo</span>
                </span>
                <span className={styles.kpiSub}>Credited order plans + activations</span>
              </dd>
            </div>
            <div>
              <dt>Orders credited</dt>
              <dd>
                <span className={styles.kpiNum}>{mine.orders.length}</span>
                <span className={styles.kpiSub}>Through your link or ID</span>
              </dd>
            </div>
            <div>
              <dt>Lines sold</dt>
              <dd>
                <span className={styles.kpiNum}>{kpi.lines}</span>
                <span className={styles.kpiSub}>Across credited orders</span>
              </dd>
            </div>
            <div>
              <dt>Activations</dt>
              <dd>
                <span className={styles.kpiNum}>{mine.activations.length}</span>
                <span className={styles.kpiSub}>SIMs activated</span>
              </dd>
            </div>
            <div>
              <dt>Refills</dt>
              <dd>
                <span className={styles.kpiNum}>{mine.refills.length}</span>
                <span className={styles.kpiSub}>{money(kpi.refillValue)} in refills</span>
              </dd>
            </div>
          </dl>

          <div className={styles.tools}>
            <LinkBuilder agentId={agentId} />

            <section className={styles.assist} aria-labelledby="assist-h">
              <p className="eyebrow">Selling in person</p>
              <h2 id="assist-h" className="h3">
                Start an assisted sale
              </h2>
              <p className={styles.assistText}>
                Helping someone sign up on this device? Start an assisted sale and every order, activation and refill
                placed in this browser is credited to <span className="mono">{agentId}</span>. The bar at the top of
                the site shows the active agent while it’s on.
              </p>
              <dl className={`kv ${styles.assistKv}`}>
                <dt>This browser credits</dt>
                <dd>
                  {crediting ? (
                    <span className="badge badge--ok">
                      <span className="dot" /> {agentId}
                    </span>
                  ) : browserAgent ? (
                    <span className="mono">{browserAgent}</span>
                  ) : (
                    <span>
                      The website <span className="mono muted">({WEB_AGENT})</span>
                    </span>
                  )}
                </dd>
              </dl>
              <div className={styles.assistActions}>
                <button
                  type="button"
                  className="btn btn--primary btn--lg"
                  onClick={startSale}
                  disabled={starting}
                  aria-busy={starting || undefined}
                >
                  Start an assisted sale
                  {!starting ? <Icon name="arrow" className="arrow" /> : null}
                </button>
                {crediting ? (
                  <button type="button" className="btn btn--quiet" onClick={() => setAgentId(null)}>
                    Stop crediting this browser
                  </button>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      </section>

      <section className="section--tight on-paper-2" aria-labelledby="act-h">
        <div className="wrap">
          <div className={styles.actHead}>
            <div>
              <p className="eyebrow">
                Credited to <span className="mono">{agentId}</span>
              </p>
              <h2 id="act-h" className="h2">
                Activity
              </h2>
            </div>
            <div className="seg" role="group" aria-label="Filter activity">
              {(["all", "order", "activation", "refill"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  className="seg__btn"
                  aria-pressed={filter === k}
                  onClick={() => setFilter(k)}
                >
                  {k === "all" ? "All" : `${KIND_LABEL[k]}s`} <span className="mono">{counts[k]}</span>
                </button>
              ))}
            </div>
          </div>

          {shown.length ? (
            <div className="table-wrap">
              <table className={`table ${styles.table}`}>
                <caption className="sr-only">
                  {filter === "all" ? "All activity" : `${KIND_LABEL[filter]}s`} credited to {agentId}, newest first
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">ID</th>
                    <th scope="col">Date</th>
                    <th scope="col">Customer / number</th>
                    <th scope="col">Plan</th>
                    <th scope="col" className="r">
                      Amount
                    </th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span className={styles.kind} data-kind={r.kind}>
                          {KIND_LABEL[r.kind]}
                        </span>
                      </td>
                      <td className="mono">{r.id}</td>
                      <td>
                        {fmtDate(r.createdAt)}
                        <span className={styles.sub}>{fmtTime(r.createdAt)}</span>
                      </td>
                      <td>
                        {r.who}
                        {r.whoSub ? <span className={styles.sub}>{r.whoSub}</span> : null}
                      </td>
                      <td className={styles.planCell}>{r.plan}</td>
                      <td className="r">
                        <span className="mono">{r.amount}</span>
                        {r.amountSub ? <span className={styles.sub}>{r.amountSub}</span> : null}
                      </td>
                      <td>
                        <span className={`badge ${r.status.ok ? "badge--ok" : ""}`}>
                          <span className="dot" /> {r.status.label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.emptyWrap}>
              {rows.length === 0 ? (
                <EmptyState
                  title={
                    <>
                      Nothing credited to <span className="mono">{agentId}</span> yet.
                    </>
                  }
                  actions={
                    <>
                      <button type="button" className="btn btn--solid btn--sm" onClick={startSale} disabled={starting}>
                        Start an assisted sale
                      </button>
                      <a href="#link-h" className="link small">
                        Get your link
                      </a>
                    </>
                  }
                >
                  Share your referral link, or start an assisted sale. Orders, activations and refills credited to you
                  land here, newest first.
                </EmptyState>
              ) : (
                <EmptyState
                  title={`No ${KIND_LABEL[filter as Kind].toLowerCase()}s credited yet.`}
                  actions={
                    <button type="button" className="btn btn--quiet btn--sm" onClick={() => setFilter("all")}>
                      Show all activity
                    </button>
                  }
                />
              )}
            </div>
          )}

          <p className={`notice ${styles.notice}`}>
            <span>
              <strong>Preview storage.</strong> Figures show what was placed in this browser only.
            </span>
          </p>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── Referral link + QR ───────────────────────── */

/** Read a colour token at runtime so the QR code matches the design system. */
function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return /^#[0-9a-f]{3,8}$/i.test(v) ? v : fallback;
}

function LinkBuilder({ agentId }: { agentId: string }) {
  const [dest, setDest] = useState("/plans");
  const [origin, setOrigin] = useState("");
  const [svg, setSvg] = useState("");
  const [copy, setCopy] = useState<"idle" | "ok" | "manual">("idle");
  const [downloading, setDownloading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setOrigin(window.location.origin);
    return () => window.clearTimeout(timer.current);
  }, []);

  const link = origin ? `${origin}${dest}?agent=${encodeURIComponent(agentId)}` : "";
  const destLabel = DESTINATIONS.find((d) => d.path === dest)?.label ?? "Home";

  useEffect(() => {
    if (!link) return;
    let cancelled = false;
    QRCode.toString(link, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      // The library needs literal colours; read them from the tokens. "#0000" = transparent.
      color: { dark: token("--ink", "#15120f"), light: "#0000" },
    })
      .then((s) => {
        if (!cancelled) setSvg(s);
      })
      .catch(() => {
        if (!cancelled) setSvg("");
      });
    return () => {
      cancelled = true;
    };
  }, [link]);

  function flash(state: "ok" | "manual") {
    setCopy(state);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopy("idle"), state === "ok" ? 2000 : 6000);
  }

  async function copyLink() {
    if (!link) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(link);
        flash("ok");
        return;
      }
    } catch {
      /* fall through to the selection fallback */
    }
    const input = inputRef.current;
    let ok = false;
    if (input) {
      input.focus();
      input.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
    }
    flash(ok ? "ok" : "manual");
  }

  async function download() {
    if (!link) return;
    setDownloading(true);
    try {
      const file = await QRCode.toString(link, {
        type: "svg",
        margin: 4,
        width: 1024,
        errorCorrectionLevel: "M",
        color: { dark: token("--ink", "#15120f"), light: token("--chalk", "#f3efe7") },
      });
      const url = URL.createObjectURL(new Blob([file], { type: "image/svg+xml" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `punch-agent-${agentId}-${destLabel.toLowerCase()}-qr.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className={`panel ${styles.builder}`} aria-labelledby="link-h">
      <div className={styles.builderHead}>
        <p className="eyebrow">Referral link</p>
        <h2 id="link-h" className="h3">
          Share your link
        </h2>
        <p className={styles.builderText}>
          Anyone who opens it is credited to you when they order, activate or refill.
        </p>
      </div>

      <Field id="ref-dest" label="Send people to">
        <select {...fieldAria("ref-dest")} className="select" value={dest} onChange={(e) => setDest(e.target.value)}>
          {DESTINATIONS.map((d) => (
            <option key={d.path} value={d.path}>
              {d.label} — {d.path}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="ref-link"
        label="Your link"
        hint={
          copy === "manual"
            ? "Couldn’t copy automatically. The link is selected — press Ctrl+C (⌘C on Mac)."
            : undefined
        }
      >
        <div className="inline-form">
          <input
            {...fieldAria("ref-link", null, copy === "manual" ? "hint" : undefined)}
            ref={inputRef}
            className="input input--mono"
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className={`btn btn--solid ${styles.copyBtn}`} onClick={copyLink} disabled={!link}>
            <Icon name={copy === "ok" ? "check" : "copy"} size={18} />
            {copy === "ok" ? "Copied" : "Copy link"}
          </button>
        </div>
      </Field>
      <p className="sr-only" aria-live="polite">
        {copy === "ok" ? "Link copied." : ""}
      </p>

      <div className={styles.qrRow}>
        <div
          className={styles.qr}
          role="img"
          aria-label={link ? `QR code that opens ${link}` : "QR code loading"}
          data-ready={svg ? true : undefined}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className={styles.qrText}>
          <p className="eyebrow">QR code · {destLabel}</p>
          <p className="small muted">For a counter card, a flyer or an event table. It opens the same link.</p>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={download}
            disabled={!svg || downloading}
            aria-busy={downloading || undefined}
          >
            <Icon name="download" size={16} /> Download QR
          </button>
        </div>
      </div>
    </section>
  );
}
