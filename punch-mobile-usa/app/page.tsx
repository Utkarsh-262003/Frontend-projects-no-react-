import Link from "next/link";
import { Icon } from "@/components/Icon";
import { InView } from "@/components/InView";
import { AgentCredit, AskButton, PlansPreview } from "@/components/home/HomeClient";
import { HeroWorkbench } from "@/components/home/HeroWorkbench";
import styles from "@/components/home/Home.module.css";
import { FAQS, INCLUDED, LIFELINE, PHONES, PLANS } from "@/lib/data";

const FROM = Math.min(...PLANS.map((p) => p.price));

const TERMS = ["No annual contract", "No credit check", "Keep your number", "eSIM or SIM card", `Plans from $${FROM}/mo`];

const MOVES = [
  {
    title: "Check your signal",
    body: "Punch in your ZIP and see 5G and LTE at your address before you spend a cent.",
    href: "/coverage",
    cta: "Coverage map",
  },
  {
    title: "Check your phone",
    body: "Enter your IMEI. We’ll tell you about 5G, HD Voice and eSIM in a few seconds.",
    href: "/bring-your-phone",
    cta: "Bring your phone",
  },
  {
    title: "Pick a plan",
    body: "Four plans, all month to month. Mix plans across lines and save from the third line.",
    href: "/plans",
    cta: "See plans",
  },
  {
    title: "Activate, keep your number",
    body: "eSIM goes live in minutes. Transfer your number at checkout — don’t cancel your old line.",
    href: "/activate",
    cta: "Activate",
  },
];

export default function Home() {
  const phones = PHONES.slice(0, 5);
  const faqs = [0, 3, 4, 1, 9].map((i) => FAQS[i]).filter(Boolean);

  return (
    <>
      <HeroWorkbench />

      {/* terms strip */}
      <div className={`${styles.terms} on-ink`}>
        <ul role="list" className={`wrap ${styles.termsList}`}>
          {TERMS.map((t) => (
            <li key={t}>
              <span className={styles.hole} aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </div>

      {/* plans */}
      <section className="section" aria-label="Plans">
        <div className="wrap">
          <PlansPreview />
        </div>
      </section>

      {/* four moves */}
      <section className={`section on-paper-2 ${styles.moves}`} aria-labelledby="moves-title">
        <div className="wrap">
          <div className={styles.movesHead}>
            <h2 id="moves-title" className="h2">
              Switching takes four moves.
            </h2>
            <p className="lede">No store visit, no paperwork, no waiting on hold. Each step links to the tool that does it.</p>
          </div>
          <InView as="ol" role="list" className={styles.movesList} threshold={0.35}>
            {MOVES.map((m, i) => (
              <li key={m.title}>
                <span className={styles.moveNo} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="h3">{m.title}</h3>
                <p className="small muted">{m.body}</p>
                <Link href={m.href} className="link small">
                  {m.cta} <Icon name="arrow" size={16} />
                </Link>
              </li>
            ))}
          </InView>
        </div>
      </section>

      {/* spec sheet */}
      <section className="section" aria-labelledby="spec-title">
        <div className={`wrap ${styles.spec}`}>
          <div className={styles.specIntro}>
            <p className="eyebrow">Spec sheet</p>
            <h2 id="spec-title" className="h2">
              On every plan. No asterisks.
            </h2>
            <p className="muted">
              The cheapest plan and the most expensive one share the same foundations. You only choose how much
              high-speed data you want.
            </p>
          </div>
          <dl className={styles.specList}>
            {INCLUDED.map((row, i) => (
              <div key={row.label}>
                <dt>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  {row.label}
                </dt>
                <dd>{row.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* phones */}
      <section className="section on-ink" aria-labelledby="phones-title">
        <div className="wrap">
          <div className={styles.phonesHead}>
            <h2 id="phones-title" className="h1">
              New phone,
              <br />
              or yours.
            </h2>
            <div className={styles.phonesAside}>
              <p className="muted">
                Most unlocked phones from the last few years work on Punch. Check yours in ten seconds, or pick up
                something new.
              </p>
              <div className={styles.btnRow}>
                <Link href="/bring-your-phone" className="btn btn--primary">
                  Check my phone <Icon name="arrow" className="arrow" />
                </Link>
                <Link href="/phones" className="btn">
                  Shop phones
                </Link>
              </div>
            </div>
          </div>

          <ul role="list" className={styles.phoneRows}>
            {phones.map((p) => (
              <li key={p.id}>
                <Link href="/phones" className={styles.phoneRow}>
                  <span className={styles.phoneBrand}>{p.brand}</span>
                  <span className={styles.phoneModel}>{p.model}</span>
                  <span className={styles.phoneSwatches} aria-hidden="true">
                    {p.colors.map((c) => (
                      <i key={c.name} style={{ background: c.hex }} />
                    ))}
                  </span>
                  <span className={styles.phoneMeta}>
                    {p.screen} · {p.fiveG ? "5G" : "4G"}
                    {p.esim ? " · eSIM" : ""}
                  </span>
                  <span className={styles.phonePrice}>${p.price}</span>
                  <Icon name="arrow" className={styles.phoneArrow} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* programs */}
      <section className={styles.programs} aria-label="Programs">
        <div className={`${styles.lifeline} on-paper-2`}>
          <div className={styles.programInner}>
            <p className="eyebrow">Federal Lifeline program</p>
            <h2 className="h2">Up to {LIFELINE.benefit} off, if you qualify.</h2>
            <p className="muted">
              Households on SNAP, Medicaid, SSI and other programs — or with income at or below 135% of the federal
              poverty guidelines — may get a monthly discount on phone service.
            </p>
            <Link href="/lifeline" className="btn btn--solid">
              Check if you may qualify <Icon name="arrow" className="arrow" />
            </Link>
          </div>
        </div>
        <div className={`${styles.agents} on-ink`}>
          <div className={styles.programInner}>
            <p className="eyebrow">Punch agents</p>
            <h2 className="h2">Sell Punch. Get credited for every line.</h2>
            <p className="muted">
              Agents get an ID and a personal link. Every order, activation and refill placed through it lands in their
              portal.
            </p>
            <div className={styles.btnRow}>
              <Link href="/agents" className="btn btn--primary">
                Become an agent <Icon name="arrow" className="arrow" />
              </Link>
              <Link href="/agents/portal" className="btn">
                Agent portal
              </Link>
            </div>
            <hr className="rule" />
            <AgentCredit />
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="section" aria-labelledby="faq-title">
        <div className={`wrap ${styles.faqGrid}`}>
          <div className={styles.faqIntro}>
            <h2 id="faq-title" className="h2">
              Questions, answered straight.
            </h2>
            <p className="muted">Still stuck? The assistant can check a ZIP or an IMEI for you, too.</p>
            <div className={styles.btnRow}>
              <AskButton>Ask Punch</AskButton>
              <Link href="/support" className="link">
                All help topics <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>
          <div className="faq">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <div>{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
