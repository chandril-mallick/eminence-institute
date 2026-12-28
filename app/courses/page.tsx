import type { Metadata } from "next";
import CoursesClient from "@/components/physics/CoursesClient";
export const metadata: Metadata = {
  title: "Courses & Physics Lab | The Eminence Institute, Kumarpara",
  description: "Classes VII-XII, JEE Main and NEET Physics courses with fees, plus five interactive touch physics labs: projectile, Newton's laws, pendulum, optics and circuits.",
};
export default function CoursesPage() { return <CoursesClient />; }
