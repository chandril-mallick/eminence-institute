"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
export default function CheckoutRedirect(){
  const router = useRouter();
  useEffect(()=>{ router.replace("/#enquiry"); },[router]);
  return <main className="grid min-h-screen place-items-center bg-[#F8FAFC] px-4 text-center"><p className="text-base font-semibold text-[#0F172A]">Taking you to the enquiry section. <Link className="underline" href="/#enquiry">Continue</Link></p></main>;
}
