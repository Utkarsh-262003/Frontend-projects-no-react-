"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ASSISTANT_EVENT } from "@/lib/assistant";
import { linePrice, MULTI_LINE, PLANS } from "@/lib/data";
import { checkImei, digits, formatImei } from "@/lib/validate";
import { estimateCoverage, TIER_LABEL } from "@/lib/zip";
import { Icon } from "./Icon";
import styles from "./ChatAssistant.module.css";

/**
 * "Ask Punch" — a scripted support assistant that runs entirely in the browser.
 * It answers common questions, and it actually runs the coverage and IMEI checks
 * when someone types a ZIP or an IMEI. Swap `reply()` for a real model or
 * support-desk API later; the UI does not need to change.
 */

type Msg = { id: number; from: "bot" | "me"; body: ReactNode };

const QUICK = ["See plans", "Check coverage", "Will my phone work?", "Keep my number", "Refill", "Become an agent"];

function L({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={styles.inlineLink}>
      {children}
    </Link>
  );
}

function reply(input: string): ReactNode {
  const text = input.toLowerCase();
  const d = digits(input);

  if (d.length === 5 && /^\D*\d{5}\D*$/.test(input.trim())) {
    const r = estimateCoverage(d);
    if (!r.ok) return r.error;
    return (
      <>
        ZIP <b className="mono">{r.zip}</b> in {r.stateName}: <b>{TIER_LABEL[r.tier]}</b>, about {r.bars}/5 bars indoors
        (sample estimate). <L href="/coverage">Open the coverage map</L>.
      </>
    );
  }

  if (d.length === 15) {
    const r = checkImei(d);
    if (!r.ok) return r.error;
    if (!r.compatible) return <>{r.reason}</>;
    return (
      <>
        IMEI <span className="mono">{formatImei(r.imei)}</span> is compatible — {r.fiveG ? "5G ready" : "4G LTE"},{" "}
        {r.esim ? "eSIM supported" : "physical SIM only"}. <L href="/plans">Pick a plan for it</L>.
      </>
    );
  }

  const has = (...w: string[]) => w.some((x) => text.includes(x));

  if (has("become an agent", "be an agent", "sell", "commission", "dealer", "retailer", "agent program", "agent id", "agent portal")) {
    return (
      <>
        Agents get an Agent ID and a personal link — every order through it is credited to them.{" "}
        <L href="/agents">Apply on the Agents page</L>, or <L href="/agents/portal">open the agent portal</L>.
      </>
    );
  }
  if (has("human", "person", "representative", "real agent", "call us", "call you", "talk to", "speak to")) {
    return (
      <>
        I can hand you to the support team. Leave your details on the <L href="/support#contact">Support page</L> and
        they’ll get back to you.
      </>
    );
  }
  if (has("cheap", "price", "cost", "plan", "how much", "unlimited", "data")) {
    const cheapest = PLANS[0];
    return (
      <>
        Four plans, all with unlimited talk & text:{" "}
        {PLANS.map((p, i) => (
          <span key={p.id}>
            {i > 0 ? ", " : ""}
            <b>{p.name}</b> ${p.price} ({p.data})
          </span>
        ))}
        . With {MULTI_LINE.minLines}+ lines every line is ${MULTI_LINE.discountPerLine} less, so {cheapest.name} drops to $
        {linePrice(cheapest, MULTI_LINE.minLines)}. <L href="/plans">Compare plans</L>.
      </>
    );
  }
  if (has("coverage", "signal", "network", "5g", "lte", "map", "zip")) {
    return <>Type your 5-digit ZIP here and I’ll check it, or open the <L href="/coverage">coverage map</L>.</>;
  }
  if (has("imei", "my phone", "compatible", "work", "byod", "bring", "unlock")) {
    return (
      <>
        Dial <span className="mono">*#06#</span> to see your IMEI, then paste the 15 digits here — I’ll check it. Or use{" "}
        <L href="/bring-your-phone">Bring your phone</L>.
      </>
    );
  }
  if (has("port", "keep my number", "transfer", "switch", "number")) {
    return (
      <>
        Yes, you can keep your number. At checkout or activation choose <b>Transfer my number</b> and enter the account
        number and transfer PIN from your current carrier. Don’t cancel the old line first.
      </>
    );
  }
  if (has("refill", "pay", "bill", "top up", "topup", "top-up", "recharge")) {
    return (
      <>
        Refill with just your Punch number — no sign-in needed: <L href="/refill">Refill & pay</L>. Add-ons like extra
        data are there too.
      </>
    );
  }
  if (has("activate", "sim", "esim", "iccid", "new sim")) {
    return (
      <>
        Have a SIM? <L href="/activate">Activate it here</L> with the 19–20 digit number on the card. On an eSIM phone
        you can be online in minutes.
      </>
    );
  }
  if (has("lifeline", "low income", "assistance", "government", "snap", "medicaid", "acp")) {
    return (
      <>
        Lifeline is a federal benefit that lowers the monthly bill for eligible households. The Affordable Connectivity
        Program (ACP) ended in 2024. <L href="/lifeline">Check if you may qualify</L>.
      </>
    );
  }
  if (has("hotspot", "tether")) {
    return <>Hotspot is included on every plan: from your plan data on Jab, up to 30 GB on Knockout. <L href="/plans">See the table</L>.</>;
  }
  if (has("phone", "iphone", "samsung", "pixel", "galaxy", "moto", "buy")) {
    return <>We stock current iPhone, Galaxy, Pixel and moto phones. <L href="/phones">Shop phones</L>, or bring your own.</>;
  }
  if (has("account", "login", "log in", "sign in", "password", "pin")) {
    return <>Sign in with your Punch number and account PIN on <L href="/account">My account</L>.</>;
  }
  if (/^\s*(hi|hello|hey|yo|sup)\b/.test(text)) {
    return <>Hey. Ask about plans, coverage, your phone, switching, refills — or type a ZIP or IMEI and I’ll check it.</>;
  }
  return (
    <>
      I didn’t catch that one. Try a ZIP code, an IMEI, or ask about plans, switching, refills or Lifeline — or reach the
      team on the <L href="/support#contact">Support page</L>.
    </>
  );
}

export function ChatAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: 0,
      from: "bot",
      body: (
        <>
          Hi — I’m the Punch assistant. Type a <b>ZIP</b> to check coverage, an <b>IMEI</b> to check your phone, or ask
          me anything about plans and switching.
        </>
      ),
    },
  ]);
  const idRef = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs, typing]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function send(text: string) {
    const t = text.trim();
    if (!t || typing) return;
    setMsgs((m) => [...m, { id: idRef.current++, from: "me", body: t }]);
    setValue("");
    setTyping(true);
    window.setTimeout(() => {
      setMsgs((m) => [...m, { id: idRef.current++, from: "bot", body: reply(t) }]);
      setTyping(false);
    }, 450 + Math.min(t.length * 12, 500));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    send(value);
  }

  // Other parts of the site can open the assistant (and ask a first question).
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const msg = (e as CustomEvent<string | undefined>).detail;
      if (msg) window.setTimeout(() => sendRef.current(msg), 150);
    };
    window.addEventListener(ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(ASSISTANT_EVENT, onOpen);
  }, []);

  // The agent portal has its own dense UI; keep the launcher out of the way there.
  if (pathname.startsWith("/agents/portal")) return null;

  return (
    <div className={styles.root}>
      {open ? (
        <section className={`${styles.panel} on-ink`} role="dialog" aria-label="Ask Punch assistant" aria-modal="false">
          <header className={styles.head}>
            <div>
              <p className={styles.title}>Ask Punch</p>
              <p className={styles.status}>
                <span className={styles.live} /> Assistant · answers instantly
              </p>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={() => {
                setOpen(false);
                launcherRef.current?.focus();
              }}
            >
              <Icon name="x" />
              <span className="sr-only">Close assistant</span>
            </button>
          </header>

          <div className={styles.list} ref={listRef} aria-live="polite">
            {msgs.map((m) => (
              <div key={m.id} className={styles.msg} data-from={m.from}>
                {m.body}
              </div>
            ))}
            {typing ? (
              <div className={`${styles.msg} ${styles.typing}`} data-from="bot" aria-label="Assistant is typing">
                <i />
                <i />
                <i />
              </div>
            ) : null}
          </div>

          <div className={styles.quick}>
            {QUICK.map((q) => (
              <button key={q} type="button" className={styles.chip} onClick={() => send(q)} disabled={typing}>
                {q}
              </button>
            ))}
          </div>

          <form className={styles.form} onSubmit={submit}>
            <label htmlFor="ask-punch-input" className="sr-only">
              Message
            </label>
            <input
              id="ask-punch-input"
              ref={inputRef}
              className="input"
              placeholder="Ask, or paste a ZIP / IMEI"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <button type="submit" className="btn btn--primary" disabled={!value.trim() || typing}>
              <Icon name="send" />
              <span className="sr-only">Send</span>
            </button>
          </form>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className={styles.launcher}
        aria-expanded={open}
        aria-label={open ? "Close assistant" : "Ask Punch assistant"}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name={open ? "x" : "chat"} />
        <span>{open ? "Close" : "Ask Punch"}</span>
      </button>
    </div>
  );
}
