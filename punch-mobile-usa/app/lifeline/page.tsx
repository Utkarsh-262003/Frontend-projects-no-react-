import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { FaqList } from "@/components/programs/FaqList";
import { Kicker, Split } from "@/components/programs/Split";
import { FAQS, LIFELINE, type Faq } from "@/lib/data";
import { Prescreener } from "./Prescreener";
import styles from "./lifeline.module.css";

export const metadata: Metadata = {
  title: "Lifeline",
  description:
    "Lifeline is a federal program that lowers the monthly cost of phone or internet service for eligible households. Check if you may qualify.",
};

const NV_URL = "https://nv.fcc.gov";

const LIFELINE_FAQS: Faq[] = [
  ...FAQS.filter((f) => f.topic === "Programs" && /lifeline/i.test(f.q + f.a)),
  {
    topic: "Programs",
    q: "What happened to the Affordable Connectivity Program?",
    a: "The Affordable Connectivity Program (ACP) stopped taking new enrollments and ended on June 1, 2024, when its funding ran out. Lifeline is a separate program, and it is still running.",
  },
  {
    topic: "Programs",
    q: "Can my household get Lifeline on more than one line?",
    a: "No. Lifeline is limited to one benefit per household, applied to one phone or internet service.",
  },
  {
    topic: "Programs",
    q: "Do I apply for Lifeline through Punch?",
    a: "Eligibility is confirmed by the FCC’s National Verifier, not by the phone company. Once you’re approved, you choose a participating provider. Where Punch offers Lifeline, your benefit is applied to an eligible plan.",
  },
  {
    topic: "Programs",
    q: "Is the pre-screen on this page an application?",
    a: "No. It is a quick check against the program rules. Nothing you enter is submitted or saved, and only the National Verifier can confirm that you qualify.",
  },
];

export default function LifelinePage() {
  return (
    <>
      <PageHead
        crumb="Lifeline"
        title="A federal discount on your monthly bill."
        lede="Lifeline is an ongoing FCC program that lowers the cost of phone or internet service for eligible households. Check if you may qualify — it’s a pre-screen, and nothing is submitted."
        aside={
          <dl className={styles.benefits}>
            <div>
              <dt>Standard benefit</dt>
              <dd>
                <span className={styles.upTo}>Up to</span>
                <span className={styles.figure}>{LIFELINE.benefit}</span>
                <span className={styles.per}>/mo</span>
              </dd>
            </div>
            <div>
              <dt>On qualifying Tribal lands</dt>
              <dd>
                <span className={styles.upTo}>Up to</span>
                <span className={styles.figure}>{LIFELINE.tribalBenefit}</span>
                <span className={styles.per}>/mo</span>
              </dd>
            </div>
          </dl>
        }
      >
        <a href="#check" className="btn btn--primary btn--lg">
          Check eligibility <Icon name="arrow" className="arrow" />
        </a>
      </PageHead>

      <section className="section" aria-labelledby="program-h">
        <div className="wrap">
          <Split
            index="01"
            label="The program"
            headId="program-h"
            title="One benefit per household, off your monthly bill."
            lede="Lifeline is an FCC program. Eligibility is checked by the FCC’s National Verifier."
          >
            <dl className={styles.spec}>
              <div>
                <dt>Benefit</dt>
                <dd>
                  Up to <b>{LIFELINE.benefit}</b> a month off phone or internet service.
                </dd>
              </div>
              <div>
                <dt>Tribal lands</dt>
                <dd>
                  Up to <b>{LIFELINE.tribalBenefit}</b> a month for households on qualifying Tribal lands.
                </dd>
              </div>
              <div>
                <dt>Who qualifies</dt>
                <dd>
                  Someone in your household takes part in a qualifying program below — or your household income is at
                  or below 135% of the Federal Poverty Guidelines.
                </dd>
              </div>
              <div>
                <dt>Limit</dt>
                <dd>One Lifeline benefit per household.</dd>
              </div>
              <div>
                <dt>How to apply</dt>
                <dd>
                  Through the FCC’s National Verifier.{" "}
                  <a href={NV_URL} className="link" target="_blank" rel="noopener noreferrer">
                    nv.fcc.gov <Icon name="link" size={16} />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </dd>
              </div>
              <div>
                <dt>With Punch</dt>
                <dd>
                  Where Punch offers Lifeline, your benefit is applied to an eligible plan.
                  <span className={`notice ${styles.specNotice}`}>Preview: participating states to be confirmed.</span>
                </dd>
              </div>
            </dl>

            <div className={styles.programs}>
              <div>
                <h3 className="eyebrow">Qualifying programs</h3>
                <ul role="list" className={styles.progList}>
                  {LIFELINE.programs.map((p) => (
                    <li key={p}>
                      <Icon name="check" size={16} />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="eyebrow">Also on qualifying Tribal lands</h3>
                <ul role="list" className={styles.progList}>
                  {LIFELINE.tribalPrograms.map((p) => (
                    <li key={p}>
                      <Icon name="check" size={16} />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className={styles.acp} aria-labelledby="acp-h">
              <h3 id="acp-h" className="eyebrow">
                About the ACP
              </h3>
              <p>
                The Affordable Connectivity Program (ACP) stopped taking new enrollments and ended on June 1, 2024,
                when its funding ran out. Lifeline is a separate program, and it’s still running.
              </p>
            </aside>
          </Split>
        </div>
      </section>

      <section id="check" className="section on-ink" aria-labelledby="check-h">
        <div className="wrap">
          <div className={styles.screenHead}>
            <Kicker index="02" label="Pre-screen" />
            <h2 id="check-h" className="h2">
              Check if you may qualify.
            </h2>
            <p className="lede">
              A few questions about your household. This is a pre-screen, not an application — nothing you enter is
              submitted or saved.
            </p>
          </div>
          <Prescreener />
        </div>
      </section>

      <section className="section" aria-labelledby="ll-faq-h">
        <div className="wrap">
          <Split index="03" label="Questions" headId="ll-faq-h" title="Lifeline, answered.">
            <FaqList items={LIFELINE_FAQS} />
          </Split>
        </div>
      </section>
    </>
  );
}
