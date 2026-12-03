import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation, ConfirmationShell } from "./Confirmation";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false },
};

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<ConfirmationShell />}>
      <Confirmation />
    </Suspense>
  );
}
