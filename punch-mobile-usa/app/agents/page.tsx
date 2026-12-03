import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { RuledList } from "@/components/programs/RuledList";
import { Split } from "@/components/programs/Split";
import { ApplyForm } from "./ApplyForm";
import styles from "./agents.module.css";

export const metadata: Metadata = {
  title: "Become an agent",
  description:
    "Sell Punch Mobile and get credited for every line. Apply for an Agent ID and a personal link, then track every order, activation and refill in the agent portal.",
};

const STEPS = [
  {
    title: "Apply",
    body: "Tell us who you are, where you sell and how. Every application is reviewed by the Punch team.",
  },
  {
    title: "Get your Agent ID and personal link",
    body: "Approved agents get an Agent ID and a link that carries it. The portal turns that link into a QR code for counters, flyers and event tables.",
    code: true,
  },
  {
    title: "Customers order through you",
    body: "They open your link and order, or type your Agent ID at checkout. Sales you make from your own device count too — start an assisted sale from the portal.",
  },
  {
    title: "Every credit shows up in your portal",
    body: "Each order, activation and refill credited to your ID is listed with the customer, plan, amount and status.",
  },
];

const AUDIENCE = [
  {
    title: "Retail stores",
    detail: "Sell SIM kits and phones at the counter. Customers type your Agent ID at checkout or scan your QR code.",
  },
  {
    title: "Independent reps",
    detail: "Share your link by text, email or social. Every order placed through it is credited to you.",
  },
  {
    title: "Community events",
    detail: "Sign people up on the spot with an assisted sale from your own phone or tablet.",
  },
  {
    title: "Online sellers",
    detail: "Put your link on your site or listings, and point it straight at plans, phones or activation.",
  },
];

function LinkAnatomy() {
  return (
    <div className={styles.anatomy}>
      <p className="eyebrow">Anatomy of an agent link</p>
      <p className={styles.url}>
        <span className={styles.urlPath}>/plans</span>
        <span className={styles.urlKey}>?agent=</span>
        <span className={styles.urlId}>YOURID</span>
      </p>
      <dl className="kv">
        <dt>Agent ID</dt>
        <dd>Issued on approval</dd>
        <dt>Works on</dt>
        <dd>Any page of the site</dd>
        <dt>Credits</dt>
        <dd>Orders, activations, refills</dd>
        <dt>Commission</dt>
        <dd>Schedule shared on approval</dd>
      </dl>
    </div>
  );
}

export default function AgentsPage() {
  return (
    <>
      <PageHead
        crumb="Agents"
        title="Sell Punch. Get credited for every line."
        lede="Apply once for an Agent ID and a personal link. Every order, activation and refill placed through either is recorded against your ID — and listed in your agent portal."
        aside={<LinkAnatomy />}
      >
        <div className={styles.headActions}>
          <a href="#apply" className="btn btn--primary btn--lg">
            Apply to sell Punch <Icon name="arrow" className="arrow" />
          </a>
          <Link href="/agents/portal" className="btn btn--quiet btn--lg">
            Agent portal sign-in
          </Link>
        </div>
      </PageHead>

      <section className="section" aria-labelledby="how-h">
        <div className="wrap">
          <Split
            index="01"
            label="How it works"
            headId="how-h"
            title="From application to credit."
            lede="Your Agent ID travels with the customer — in the link they open, or typed at checkout."
          >
            <ol role="list" className={styles.steps}>
              {STEPS.map((s, i) => (
                <li key={s.title} className={styles.step}>
                  <span className={styles.stepNo} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className={styles.stepBody}>
                    <h3 className="h3">{s.title}</h3>
                    <p>{s.body}</p>
                    {s.code ? (
                      <p className={styles.code}>
                        <span className="sr-only">Example link: </span>
                        <span className={styles.codePath}>/plans</span>?agent=<b>YOURID</b>
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Split>
        </div>
      </section>

      <section className="section on-paper-2" aria-labelledby="who-h">
        <div className="wrap">
          <Split
            index="02"
            label="Who it’s for"
            headId="who-h"
            title="Anyone who already talks to customers."
            lede="Sell from a store, a stall, a phone or a web page. The credit works the same way."
          >
            <RuledList items={AUDIENCE} size="lg" label="Who the agent program is for" />
            <p className={styles.fine}>
              Commission rates and payout terms aren’t published on this site. The commission schedule and the agent
              agreement are shared with you on approval.
            </p>
          </Split>
        </div>
      </section>

      <section id="apply" className="section" aria-labelledby="apply-h">
        <div className="wrap">
          <Split
            index="03"
            label="Apply"
            headId="apply-h"
            title="Apply to sell Punch."
            lede="We review your application, then send your Agent ID, your personal link and the commission schedule."
            after={
              <p className="small muted">
                Already approved?{" "}
                <Link href="/agents/portal" className="link">
                  Sign in to the portal
                </Link>
              </p>
            }
          >
            <ApplyForm />
          </Split>
        </div>
      </section>
    </>
  );
}
