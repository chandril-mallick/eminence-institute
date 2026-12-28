import type { Metadata } from "next";
// Checkout component code is kept in components/Checkout.tsx for a real
// payment gateway later. Public route redirects to the enquiry section.
import CheckoutRedirect from "@/components/CheckoutRedirect";
export const metadata: Metadata = { title: "Enquire | The Eminence Institute", description: "Ask about a batch at The Eminence Institute, Kumarpara. Call or WhatsApp +91 82402 15962." };
export default function CheckoutPage(){ return <CheckoutRedirect/>; }
