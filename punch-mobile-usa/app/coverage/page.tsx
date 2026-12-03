import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { NextLinks } from "@/components/self-service/NextLinks";
import { PLANS } from "@/lib/data";
import { TIER_DETAIL, TIER_LABEL, type Tier } from "@/lib/zip";
import { CoverageExplorer } from "./CoverageExplorer";
import s from "./coverage.module.css";

export const metadata: Metadata = {
  title: "Coverage map",
  description: "Enter a ZIP code to see the Punch network tier and indoor signal we estimate there.",
};

const TIERS: Tier[] = ["5g-plus", "5g", "lte"];
const FROM = Math.min(...PLANS.map((p) => p.price));

const NOTES = [
  {
    title: "It’s an estimate",
    text: "Coverage changes with terrain, buildings, weather and how busy the network is. Treat the tier as a guide, not a guarantee.",
  },
  {
    title: "Indoors is different",
    text: "Walls, basements and coated glass weaken signal, so indoor signal varies from building to building. The bars are an indoor estimate.",
  },
  {
    title: "Wi-Fi calling fills the gaps",
    text: "Every plan includes Wi-Fi calling, so calls and texts still go through over Wi-Fi where signal is weak.",
  },
];

export default function CoveragePage() {
  return (
    <>
      <PageHead
        crumb="Coverage"
        title="Coverage, ZIP by ZIP."
        lede="Punch in a ZIP code. We light up its state on the map and estimate the network tier and indoor signal you can expect there."
      />

      <CoverageExplorer />

      <section className="section" aria-labelledby="read-map">
        <div className={`wrap ${s.notes}`}>
          <div className={s.notesHead}>
            <p className="eyebrow">In plain words</p>
            <h2 id="read-map" className="h2">
              How to read the map
            </h2>
          </div>

          <div className={s.notesBody}>
            <ol role="list" className={s.notesList}>
              {NOTES.map((n, i) => (
                <li key={n.title}>
                  <span className={s.noteNo}>{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="h3">{n.title}</h3>
                  <p className={s.noteText}>{n.text}</p>
                </li>
              ))}
            </ol>

            <div className={s.tierKey}>
              <h3 className="eyebrow">What the tiers mean</h3>
              <dl>
                {TIERS.map((t) => (
                  <div key={t}>
                    <dt>
                      <i className={s.swatch} data-tier={t} aria-hidden="true" />
                      {TIER_LABEL[t]}
                    </dt>
                    <dd>{TIER_DETAIL[t]}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <p className="notice">
              <span>
                <strong>Preview build.</strong> The state comes from real USPS ZIP prefixes. The coverage tier and signal
                bars on this page are simulated from the ZIP code.
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="section--tight on-paper-2" aria-labelledby="cov-next">
        <div className={`wrap ${s.nextGrid}`}>
          <div className={s.nextHead}>
            <p className="eyebrow">Covered?</p>
            <h2 id="cov-next" className="h2">
              Next: your phone, then a plan.
            </h2>
          </div>
          <NextLinks
            items={[
              {
                href: "/bring-your-phone",
                title: "Check your phone",
                detail: "Enter its IMEI to confirm 5G, HD Voice and eSIM support.",
              },
              {
                href: "/plans",
                title: "Pick a plan",
                detail: `Unlimited talk & text on every plan, from $${FROM}/mo.`,
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
