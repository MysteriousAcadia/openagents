"use client";

import dynamic from "next/dynamic";

// Wallet interaction uses browser APIs (indexedDB, localStorage) — load client-side only
const RegisterForm = dynamic(() => import("./RegisterForm"), { ssr: false });

export default function RegisterPage() {
  return <RegisterForm />;
}
