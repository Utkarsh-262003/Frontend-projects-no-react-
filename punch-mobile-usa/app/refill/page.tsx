import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { RefillFlow } from "./RefillFlow";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Refill & pay",
  description: "Pay your Punch bill or refill without signing in: renew or switch your plan, add data, and pay by card.",
};

export default function RefillPage() {
  return (
    <>
      <PageHead
        crumb="Refill"
        title="Refill or pay. No sign-in."
        lede="Enter your Punch number, renew or switch your plan, add data if you need it, and pay by card. No password needed."
        aside={
          <div className={s.auto}>
            <p className="eyebrow">Auto-refill</p>
            <p>Rather not do this every month? Sign in and turn on auto-refill — your plan renews on its own.</p>
            <Link href="/account" className="link">
              Go to my account <Icon name="arrow" size={16} />
            </Link>
          </div>
        }
      />
      <RefillFlow />
    </>
  );
}
