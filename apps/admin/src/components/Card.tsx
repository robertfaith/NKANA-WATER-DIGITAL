import type { ReactNode } from "react";

import Logo from "../assets/NkanaLogo.png";

/** The page people see before they are in. */
export default function Card({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="water flex min-h-screen items-center justify-center p-4">
      <section className="w-full max-w-md rounded-[20px] bg-white p-7 shadow-2xl sm:p-9">
        <img src={Logo} alt="Nkana Water logo" className="h-16 w-16 object-contain" />
        <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
        <p className="mt-2 mb-6 text-sm leading-6 text-dim">{intro}</p>
        {children}
      </section>
    </main>
  );
}
