"use client";

import { useEffect } from "react";

/* If any image fails (stale cache / flaky network), reload it fresh
   up to twice with a cache-busting query instead of leaving a blank. */
export default function ImageReload() {
  useEffect(() => {
    const retry = (img: HTMLImageElement) => {
      const tries = Number(img.dataset.retry || "0");
      if (tries >= 2 || !img.src) return;
      img.dataset.retry = String(tries + 1);
      const url = new URL(img.src, window.location.href);
      url.searchParams.set("retry", `${Date.now()}-${tries + 1}`);
      window.setTimeout(() => { img.src = url.toString(); }, 400 * (tries + 1));
    };
    const onError = (e: Event) => {
      if (e.target instanceof HTMLImageElement) retry(e.target);
    };
    document.addEventListener("error", onError, true);
    // Images that already failed before hydration
    document.querySelectorAll("img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0 && img.src) retry(img);
    });
    return () => document.removeEventListener("error", onError, true);
  }, []);
  return null;
}
