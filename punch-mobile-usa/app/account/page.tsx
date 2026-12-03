import type { Metadata } from "next";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = {
  title: "My account",
  description: "Sign in with your Punch number to see usage, renewal, auto-refill and your recent activity.",
};

export default function AccountPage() {
  return <AccountClient />;
}
