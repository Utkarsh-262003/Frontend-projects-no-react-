import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { Icon } from "@/components/Icon";
import { ImeiChecker } from "@/components/ImeiChecker";
import { PageHead } from "@/components/PageHead";
import { NextLinks } from "@/components/self-service/NextLinks";
import { PLANS } from "@/lib/data";
import { SwitchChecklist } from "./SwitchChecklist";
import s from "./byop.module.css";

export const metadata: Metadata = {
  title: "Bring your phone",
  description: "Check your phone works on Punch with its IMEI, then switch with eSIM or a physical SIM and keep your number.",
};

const FROM = Math.min(...PLANS.map((p) => p.price));

function MenuPath({ parts }: { parts: string[] }) {
  return (
    <p className={s.path}>
      {parts.map((p, i) => (
        <Fragment key={p}>
          {i > 0 ? (
            <>
              <Icon name="arrow" size={14} className={s.sep} />
              <span className="sr-only">, </span>
            </>
          ) : null}
          <span className={s.crumb}>{p}</span>
        </Fragment>
      ))}
    </p>
  );
}

export default function BringYourPhonePage() {
  return (
    <>
      <PageHead
        crumb="Bring your phone"
        title="Keep your phone. Switch to Punch."
        lede="Most unlocked phones from the last few years work on Punch. Enter your IMEI to check yours: 5G, HD Voice and eSIM support, in one go."
        aside={
          <div className={`panel ${s.checkPanel}`}>
            <p className="eyebrow">Compatibility check</p>
            <ImeiChecker size="md" />
          </div>
        }
      />

      <section className="section" aria-labelledby="find-imei">
        <div className={`wrap ${s.split}`}>
          <div className={s.splitHead}>
            <p className="eyebrow">Step one</p>
            <h2 id="find-imei" className="h2">
              Find your IMEI
            </h2>
            <p className={`muted ${s.measure}`}>
              A 15-digit number that identifies your phone. Any one of these will show it.
            </p>
          </div>

          <ol role="list" className={s.ruled}>
            <li>
              <span className={s.n}>01</span>
              <div className={s.rowBody}>
                <h3 className="h3">Any phone</h3>
                <p>Open the phone app and dial</p>
                <p className={s.keys}>
                  <span className="sr-only">*#06#</span>
                  {"*#06#".split("").map((k, i) => (
                    <kbd key={i} aria-hidden="true">
                      {k}
                    </kbd>
                  ))}
                </p>
                <p className="small muted">
                  The IMEI appears on screen. Phones with two SIM slots show two numbers — use the first.
                </p>
              </div>
            </li>
            <li>
              <span className={s.n}>02</span>
              <div className={s.rowBody}>
                <h3 className="h3">iPhone</h3>
                <MenuPath parts={["Settings", "General", "About"]} />
                <p className="small muted">Scroll to IMEI. Touch and hold the number to copy it.</p>
              </div>
            </li>
            <li>
              <span className={s.n}>03</span>
              <div className={s.rowBody}>
                <h3 className="h3">Android</h3>
                <MenuPath parts={["Settings", "About phone", "Status"]} />
                <p className="small muted">
                  Some phones list it as “IMEI information”. Menu names vary by maker — if you can’t find it, search
                  Settings for “IMEI”.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="section on-paper-2" aria-labelledby="before-switch">
        <div className="wrap">
          <div className={s.headRow}>
            <div className={s.splitHead}>
              <p className="eyebrow">Step two</p>
              <h2 id="before-switch" className="h2">
                Before you switch
              </h2>
            </div>
            <p className={`lede ${s.headLede}`}>
              Four things to sort out before you activate. Tick them off as you go — the list stays on this page
              only.
            </p>
          </div>
          <SwitchChecklist />
        </div>
      </section>

      <section className="section" aria-labelledby="sim-compare">
        <div className="wrap">
          <div className={s.headRow}>
            <div className={s.splitHead}>
              <p className="eyebrow">Step three</p>
              <h2 id="sim-compare" className="h2">
                eSIM or physical SIM
              </h2>
            </div>
            <p className={`lede ${s.headLede}`}>
              Same network, same plans. The only difference is how the SIM gets to your phone.
            </p>
          </div>

          <div className={s.compare}>
            <section className={s.col} aria-labelledby="c-esim">
              <div className={s.colHead}>
                <h3 id="c-esim" className={s.colTitle}>
                  eSIM
                </h3>
                <span className="badge">Fastest to start</span>
              </div>
              <p className={s.colLead}>A digital SIM you download to your phone.</p>
              <dl className={s.spec}>
                <div>
                  <dt>Getting online</dt>
                  <dd>In minutes — nothing to wait for in the mail.</dd>
                </div>
                <div>
                  <dt>How it arrives</dt>
                  <dd>You scan a QR code at the end of activation.</dd>
                </div>
                <div>
                  <dt>Works with</dt>
                  <dd>eSIM-capable phones only.</dd>
                </div>
                <div>
                  <dt>Good to know</dt>
                  <dd>The IMEI check above tells you if your phone supports eSIM.</dd>
                </div>
              </dl>
            </section>

            <section className={s.col} aria-labelledby="c-psim">
              <div className={s.colHead}>
                <h3 id="c-psim" className={s.colTitle}>
                  Physical SIM
                </h3>
              </div>
              <p className={s.colLead}>A SIM card that goes in your phone’s SIM tray.</p>
              <dl className={s.spec}>
                <div>
                  <dt>Getting online</dt>
                  <dd>Once the SIM arrives and you activate it.</dd>
                </div>
                <div>
                  <dt>How it arrives</dt>
                  <dd>Ships to you by mail.</dd>
                </div>
                <div>
                  <dt>Works with</dt>
                  <dd>Any compatible phone with a SIM tray.</dd>
                </div>
                <div>
                  <dt>Good to know</dt>
                  <dd>Keep the plastic card it comes on — the SIM number printed there is what you activate with.</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </section>

      <section className="section on-ink" aria-labelledby="byop-next">
        <div className={`wrap ${s.ctaGrid}`}>
          <div className={s.ctaMain}>
            <p className="eyebrow">Phone checks out?</p>
            <h2 id="byop-next" className="h2">
              Pick a plan for it.
            </h2>
            <p className="lede">
              Unlimited talk &amp; text on every plan, from ${FROM}/mo. Month to month, no contract.
            </p>
            <div>
              <Link href="/plans" className="btn btn--primary btn--lg">
                See plans <Icon name="arrow" className="arrow" />
              </Link>
            </div>
          </div>
          <NextLinks
            items={[
              {
                href: "/activate",
                title: "Already have a SIM?",
                detail: "Activate it now — physical SIM or eSIM, new number or your own.",
              },
              {
                href: "/coverage",
                title: "Check coverage",
                detail: "See the network tier we estimate at your ZIP code.",
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
