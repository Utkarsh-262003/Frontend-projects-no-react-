import type { Metadata } from "next";
import { Split } from "@/components/programs/Split";
import { ContactForm } from "./ContactForm";
import { SupportClient } from "./SupportClient";
import styles from "./support.module.css";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Search answers about plans, switching, phones, your account and Lifeline. Quick guides for activation, refills and coverage, and a contact form.",
};

export default function SupportPage() {
  return (
    <>
      <SupportClient />

      <section id="contact" className="section on-paper-2" aria-labelledby="contact-h">
        <div className="wrap">
          <Split
            index="03"
            label="Contact"
            headId="contact-h"
            title="Still stuck? Send us a message."
            lede="Tell us what’s going on and where to reach you."
            after={
              <p className={styles.askNote}>
                <span className={styles.askDot} aria-hidden="true" />
                <span>
                  For instant answers, open <b>Ask Punch</b> at the bottom right of any page. It can check coverage for
                  a ZIP or compatibility for an IMEI while you wait.
                </span>
              </p>
            }
          >
            <ContactForm />
          </Split>
        </div>
      </section>
    </>
  );
}
