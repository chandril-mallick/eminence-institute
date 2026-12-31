"use client";
export default function Copyright({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      © {new Date().getFullYear()} The Eminence Institute. All rights reserved.
    </p>
  );
}
