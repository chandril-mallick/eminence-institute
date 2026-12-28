"use client";
import { useEffect } from "react";
export default function CheckoutRedirect(){
  useEffect(()=>{ window.location.replace("/#enquiry"); },[]);
  return <main className="grid min-h-screen place-items-center bg-[#F8FAFC] px-4 text-center"><p className="text-base font-semibold text-[#0F172A]">Taking you to the enquiry section. <a className="underline" href="/#enquiry">Continue</a></p></main>;
}
