import type { Metadata } from "next";
import MockTestClient from "@/components/physics/MockTestClient";
export const metadata: Metadata = {
  title: "Mock Tests | The Eminence Institute, Kumarpara",
  description: "Timed online mock tests with instant scorecard for enrolled Eminence Institute students, Classes VII-XII, JEE Main and NEET Physics.",
};
export default function MockTestPage() { return <MockTestClient />; }
