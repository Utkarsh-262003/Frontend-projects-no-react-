import type { Metadata } from "next";
import { PortalClient } from "./PortalClient";

export const metadata: Metadata = {
  title: "Agent portal",
  description:
    "Punch agent portal: credited orders, activations and refills, your referral link and QR code, and assisted sales.",
};

export default function AgentPortalPage() {
  return <PortalClient />;
}
