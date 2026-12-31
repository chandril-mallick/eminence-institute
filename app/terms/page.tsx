import type { Metadata } from "next";
import { Card } from "@astryxdesign/core/Card";
import Copyright from "@/components/Copyright";
import { Divider } from "@astryxdesign/core/Divider";
import { Link as AstryxLink } from "@astryxdesign/core/Link";

export const metadata: Metadata = {
  title: "Terms | The Eminence Institute",
  description: "Terms for The Eminence Institute website, fees and admission enquiry.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-mist px-4 py-12 sm:px-6">
      <Card className="mx-auto max-w-3xl rounded-3xl p-6 sm:p-10"><article>
        <AstryxLink href="/" hasUnderline>← Back to home</AstryxLink>
        <h1 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">Terms</h1>
        <p className="mt-3 text-sm font-semibold text-muted">The Eminence Institute · Abir Sengupta (Abir Sir) · Kumarpara, Kolkata 700028</p>
        <div className="mt-8 space-y-6 leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Courses &amp; admission</h2>
            <p className="mt-2">The Eminence Institute offers Physics (flagship), Chemistry and science support for Classes VII–XII, including ICSE, ISC and CBSE board preparation, JEE Main and NEET. Admission, batch allocation and batch timings are confirmed personally by Abir Sir — sending the website enquiry does not by itself confirm a seat.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Fees</h2>
            <p className="mt-2">Fees shown on this website are ₹1,000-₹2,000/month depending on course, plus a one-time ₹500 admission fee. The final fee payable is confirmed by Abir Sir before admission.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Payment</h2>
            <p className="mt-2">No payment is taken on this website. Fee payment is arranged directly with the institute after admission is confirmed by Abir Sir. Never enter a card number, CVV or UPI PIN on this website.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Results &amp; reviews</h2>
            <p className="mt-2">Student results and Google review highlights shown on this site are presented as shared on the institute&apos;s Google Business Profile (4.8 stars, 63 reviews). Individual results vary with student effort and examination conditions; no rank or score is guaranteed.</p>
          </section>
          <section>
            <h2 className="font-display text-xl font-extrabold text-navy">Contact</h2>
            <p className="mt-2">Call or WhatsApp <a className="font-bold text-navy underline decoration-cobalt decoration-2 underline-offset-4" href="tel:+918240215962">+91 82402 15962</a>. Institute: 128 Nalta Mahajati Road, Kumarpara Bazar Rd (near Auxilium Convent School), Kolkata 700028. Hours: Mon 3:00–10:30 PM, Tue 2:30–9:00 PM, Wed 3:00–10:00 PM, Thu 2:30–10:30 PM, Fri 3:00–10:30 PM, Sat 3:00–10:00 PM, Sun closed.</p>
          </section>
        </div>
        <div className="mt-10"><Divider /></div>
        <p className="flex flex-wrap gap-4 pt-6 text-sm font-bold">
          <AstryxLink href="/privacy">Privacy Policy</AstryxLink>
          <AstryxLink href="/#courses">Courses</AstryxLink>
          <AstryxLink href="/#enquiry">Enquiry</AstryxLink>
        </p>
      </article></Card>
      <footer className="mt-8 text-center"><Copyright className="text-sm text-slate-500" /></footer>
    </main>
  );
}
