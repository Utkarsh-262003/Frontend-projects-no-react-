import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { CheckoutFlow } from "./CheckoutFlow";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Set up your lines, add contact and shipping details, and pay. No contract, no credit check.",
};

export default function CheckoutPage() {
  return (
    <>
      <PageHead
        crumb="Checkout"
        title="Checkout."
        lede="Set up each line, tell us where to send things, then pay. Your cart is saved in this browser."
      />
      <section className="section--tight">
        <div className="wrap">
          <CheckoutFlow />
        </div>
      </section>
    </>
  );
}
