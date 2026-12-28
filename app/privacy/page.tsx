import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | The Eminence Institute",
  description: "Privacy policy for The Eminence Institute website and enquiry form.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-mist px-4 py-12 sm:px-6">
      <article className="mx-auto max-w-3xl rounded-3xl bg-white p-6 ring-1 ring-border sm:p-10">
        <Link href="/" className="text-sm font-extrabold text-cobalt underline-offset-4 hover:underline">← Back to home</Link>
        <h1 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-sm font-semibold text-muted">The Eminence Institute · Kumarpara, Kolkata 700028 · +91 82402 15962</p>
        <div className="mt-8 space-y-6 leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Enquiry form</h2>
            <p className="mt-2">The enquiry form on this website does not store anything. It opens WhatsApp with your name, class and message prefilled, and nothing is sent until you press send in WhatsApp. No payment is taken on this website. Never enter a card number, CVV, UPI PIN or password on this site.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">WhatsApp &amp; phone contact</h2>
            <p className="mt-2">If you choose to send an enquiry through WhatsApp or call +91 82402 15962, the information you share there is used only to respond about courses, batch timings, fees and admission at The Eminence Institute.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Fees shown on this website</h2>
            <p className="mt-2">Monthly fees are shown with the one-time ₹500 admission fee. The final fee and batch timing are confirmed personally by Abir Sir before admission.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Third-party services</h2>
            <p className="mt-2">This site links to Google Maps and Google reviews, and embeds a Google map of the institute location. Those services operate under Google&apos;s own privacy policy.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Contact</h2>
            <p className="mt-2">Questions about privacy: call or WhatsApp <a className="font-bold text-navy underline decoration-amberx decoration-2 underline-offset-4" href="tel:+918240215962">+91 82402 15962</a>, or visit 128 Nalta Mahajati Road, Kumarpara Bazar Rd (near Auxilium Convent School), Kolkata 700028.</p>
          </section>
        </div>
        <p className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6 text-sm font-bold">
          <Link href="/terms" className="text-cobalt underline-offset-4 hover:underline">Terms</Link>
          <Link href="/#courses" className="text-cobalt underline-offset-4 hover:underline">Courses</Link>
          <Link href="/#enquiry" className="text-cobalt underline-offset-4 hover:underline">Enquiry</Link>
        </p>
      </article>
    </main>
  );
}
