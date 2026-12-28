"use client";
import { MotionConfig } from "motion/react";
import { SNAPPY_SPRING } from "@/lib/physics-ui";
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={SNAPPY_SPRING}>{children}</MotionConfig>;
}
