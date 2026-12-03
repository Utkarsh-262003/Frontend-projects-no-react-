import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { ActivateWizard } from "./ActivateWizard";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Activate your SIM",
  description: "Activate a Punch SIM or eSIM: choose a plan, get a new number or keep yours, and pay for the first month.",
};

const NEED: { icon: IconName; title: string; text: string }[] = [
  { icon: "sim", title: "Your Punch SIM", text: "Or a phone that supports eSIM." },
  { icon: "card", title: "A debit or credit card", text: "For the first month." },
  {
    icon: "phone",
    title: "To keep your number",
    text: "The account number and transfer PIN from your current carrier.",
  },
];

export default function ActivatePage() {
  return (
    <>
      <PageHead
        crumb="Activate"
        title="Activate your SIM."
        lede="Five short steps: SIM, plan, number, details, payment. Physical SIM or eSIM, new number or the one you have."
        aside={
          <div className={s.need}>
            <p className="eyebrow">Have these ready</p>
            <ul role="list">
              {NEED.map((n) => (
                <li key={n.title}>
                  <Icon name={n.icon} className={s.needIcon} />
                  <span>
                    <strong>{n.title}</strong>
                    <span className={s.needText}>{n.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
      />
      <section className="section" aria-label="Activation">
        <ActivateWizard />
      </section>
    </>
  );
}
