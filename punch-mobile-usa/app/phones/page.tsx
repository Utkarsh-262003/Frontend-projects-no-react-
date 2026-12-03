import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { PhoneCatalog } from "./PhoneCatalog";
import styles from "./phones.module.css";

export const metadata: Metadata = {
  title: "Phones",
  description:
    "5G phones from Apple, Samsung, Google and Motorola, set up for the Punch network. Pick a color and a plan, or bring the phone you have.",
};

const BYO_STEPS = [
  { title: "Dial *#06#", detail: "Your phone shows its 15-digit IMEI." },
  { title: "Enter the IMEI", detail: "We check 5G, HD Voice and eSIM support." },
  { title: "Pick a plan", detail: "Keep your number and switch when you’re ready." },
];

export default function PhonesPage() {
  return (
    <>
      <PageHead
        crumb="Phones"
        title="Phones, set up for Punch."
        lede="Current 5G phones from Apple, Samsung, Google and Motorola. Pick the color and the plan; it arrives ready for our network."
        aside={
          <div className={styles.headAside}>
            <p className="eyebrow">Bring your own</p>
            <p className={styles.headAsideTitle}>Already have a phone?</p>
            <p className={styles.headAsideText}>Most unlocked phones from the last few years work on Punch.</p>
            <Link href="/bring-your-phone" className="btn">
              Check it <Icon name="arrow" className="arrow" />
            </Link>
          </div>
        }
      />

      <PhoneCatalog />

      <section className={`section on-ink ${styles.band}`} aria-labelledby="byo-title">
        <div className={`wrap ${styles.bandGrid}`}>
          <div className={styles.bandCopy}>
            <p className="eyebrow">Keeping your phone?</p>
            <h2 id="byo-title" className="h1">
              Bring it. Keep your number.
            </h2>
            <p className="lede">
              Check your phone’s IMEI before you pay for anything. If it works on Punch, pick a plan and you’re done.
            </p>
            <div className={styles.bandActions}>
              <Link href="/bring-your-phone" className="btn btn--primary btn--lg">
                Check my phone <Icon name="arrow" className="arrow" />
              </Link>
              <Link href="/plans" className="link">
                See plans
              </Link>
            </div>
          </div>
          <ol role="list" className={styles.bandSteps}>
            {BYO_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className={styles.bandNo}>{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.bandStepTitle}>{s.title}</span>
                <span className={styles.bandStepDetail}>{s.detail}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
