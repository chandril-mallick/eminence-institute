import { PageSkeleton } from "@/components/Skeletons";

/* Instant animated skeleton on route navigation (lazy route chunks),
   instead of a blank/frozen previous page. */
export default function Loading() {
  return <PageSkeleton />;
}
