import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <main className="dn-page flex min-h-screen flex-col items-center justify-center bg-[#101217] px-6 py-16 text-center text-white">
      <Link
        href="/"
        className="inline-flex items-center rounded-full bg-white px-4 py-2"
        aria-label="DottNest Home"
      >
        <Image src="/dottnest-wordmark.png" alt="DottNest" width={160} height={22} />
      </Link>

      <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#C6F36B]/30 bg-[#C6F36B]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
        Error · 404
      </div>

      <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
        This part isn&rsquo;t <span className="text-[#FB6107]">on the sheet.</span>
      </h1>
      <p className="mt-3 max-w-md text-sm text-white/70">
        The page you&rsquo;re looking for may have moved, or the URL doesn&rsquo;t exist.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#FB6107] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#e55604]"
        >
          Go home <ArrowRight size={16} />
        </Link>
        <Link
          href="/workspace"
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          Open workspace
        </Link>
      </div>
    </main>
  );
}
