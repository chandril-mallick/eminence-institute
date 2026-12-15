import type { Metadata } from "next";
import { Suspense } from "react";
import Checkout from "@/components/Checkout";

export const metadata: Metadata = {
  title: "Enroll Now — Demo Checkout Preview | The Eminence Institute",
  description:
    "Enroll at The Eminence Institute with Abir Sir. Read your course details, add student details and pay with PhonePe, Google Pay, UPI or card.",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-mist font-display font-extrabold text-navy">Loading secure checkout…</div>}>
      <Checkout />
    </Suspense>
  );
}
