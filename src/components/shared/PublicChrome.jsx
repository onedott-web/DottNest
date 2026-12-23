"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, LogIn, Mail, Menu, PlayCircle, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import FeedbackModal from "@/components/shared/FeedbackModal";

const NAV_MENUS = [
  {
    key: "product",
    label: "Product",
    items: [
      { href: "/#features", title: "Features", desc: "True-shape nesting, clearances, hole packing & validation." },
      { href: "/#workflow", title: "How it works", desc: "Step-by-step workflow from SVG/DXF import to cut-ready export." },
      { href: "/#formats", title: "File formats", desc: "Supported SVG and ASCII DXF geometry, units & prep." },
    ],
  },
  {
    key: "solutions",
    label: "Solutions",
    items: [
      { href: "/use-cases", title: "Overview", desc: "Real-world nesting workflows across shops and studios." },
      { href: "/use-cases/sign-making", title: "Sign makers", desc: "Acrylic letters, logos, sets, and mixed-size signage." },
      { href: "/use-cases/laser-cutting", title: "Laser cutting", desc: "Tighter sheet utilization with kerf & gap control." },
      { href: "/use-cases/cnc-fabrication", title: "CNC fabrication", desc: "2D sheet profiles, grain orientation, and keep-outs." },
      { href: "/use-cases/makers", title: "Makers & designers", desc: "Prototypes, flat-pack kits, and repeat part runs." },
    ],
  },
  {
    key: "resources",
    label: "Resources",
    items: [
      { href: "/help", title: "Help center", desc: "Searchable manual, shortcuts, and troubleshooting." },
      { href: "/privacy", title: "Privacy policy", desc: "How DottNest handles design files and account data." },
      { href: "/terms", title: "Terms of use", desc: "Terms for using DottNest and exporting layouts." },
    ],
  },
];

function InstagramIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function getUserInitials(user) {
  const source =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    "";
  const parts = String(source)
    .trim()
    .split(/[\s.@_-]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "DN").toUpperCase();
}

export function PublicHeader({ activeRoute = "/" }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [user, setUser] = useState(null);
  const navRef = useRef(null);
  const mobileButtonRef = useRef(null);
  const mobileNavId = useId();

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileOpen]);

  useEffect(() => {
    let active = true;
    let subscription = null;
    try {
      const supabase = getSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        if (active) setUser(data?.user ?? null);
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setUser(session?.user ?? null);
      });
      subscription = listener?.subscription ?? null;
    } catch {
      // Public pages remain usable without Supabase client env vars
    }
    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    function handleOutside(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
        if (mobileButtonRef.current?.getAttribute("aria-expanded") === "true") {
          mobileButtonRef.current.focus({ preventScroll: true });
        }
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const userInitials = user ? getUserInitials(user) : "";
  const userLabel =
    user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || "Account";

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 border-b border-[#E5E7EB]/85 bg-[#FAFAF8]/85 text-[#101217] backdrop-blur-md"
    >
      <div className="dn-wrap flex h-[72px] items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="DottNest Home"
          className="inline-flex shrink-0 items-center rounded-xl py-1.5 transition hover:opacity-85"
        >
          <Image
            src="/dottnest-wordmark.png"
            alt="DottNest"
            width={140}
            height={20}
            className="block h-auto w-[132px] sm:w-[144px]"
            priority
          />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_MENUS.map((menu) => {
            const isOpen = openMenu === menu.key;
            return (
              <div
                key={menu.key}
                className="relative"
                onMouseEnter={() => setOpenMenu(menu.key)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(isOpen ? null : menu.key)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                    isOpen
                      ? "bg-[#101217]/8 text-[#101217]"
                      : "text-[#20242C]/80 hover:bg-[#101217]/5 hover:text-[#101217]"
                  }`}
                >
                  <span>{menu.label}</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full z-60 w-[220px] pt-2">
                    <div className="grid gap-0.5 rounded-2xl border border-[#E5E7EB] bg-white/95 p-1.5 shadow-[0_20px_50px_-15px_rgba(16,18,23,0.16)] backdrop-blur-md">
                      {menu.items.map((item) => {
                        const active = activeRoute === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenMenu(null)}
                            className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium no-underline transition ${
                              active
                                ? "bg-[#FB6107]/10 text-[#FB6107] font-semibold"
                                : "text-[#101217] hover:bg-[#FAFAF8]"
                            }`}
                          >
                            <span>{item.title}</span>
                            {active ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#FB6107]" />
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/#tutorial"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#5271FF]/25 bg-[#5271FF]/8 px-3.5 text-xs font-bold !text-[#5271FF] transition hover:-translate-y-0.5 hover:border-[#5271FF]/45 hover:bg-[#5271FF]/14"
          >
            <PlayCircle size={14} /> Tutorial
          </Link>
          <Link
            href="/workspace"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#FB6107] px-4 text-xs font-bold !text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#e55604]"
          >
            {user ? "Open workspace" : "Start nesting"} <ArrowUpRight size={14} />
          </Link>
          {user ? (
            <Link
              href="/account"
              aria-label={`Account settings (${userLabel})`}
              title={`Account settings · ${userLabel}`}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-extrabold tracking-tight !text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#20242C] ${
                activeRoute === "/account"
                  ? "border-[#FB6107] bg-[#101217] ring-2 ring-[#FB6107]/25"
                  : "border-[#101217] bg-[#101217]"
              }`}
            >
              {userInitials}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold !text-[#101217] shadow-xs transition hover:border-[#101217]/30"
            >
              <LogIn size={14} /> Sign in
            </Link>
          )}
        </div>

        {/* Mobile Controls: Account / Sign-in BEFORE Hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          {user ? (
            <Link
              href="/account"
              aria-label={`Account settings (${userLabel})`}
              title={`Account settings · ${userLabel}`}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-extrabold tracking-tight !text-white shadow-xs transition ${
                activeRoute === "/account"
                  ? "border-[#FB6107] bg-[#101217] ring-2 ring-[#FB6107]/25"
                  : "border-[#101217] bg-[#101217]"
              }`}
            >
              {userInitials}
            </Link>
          ) : (
            <Link
              href="/login"
              aria-label="Sign in"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-bold !text-[#101217] shadow-xs transition hover:border-[#101217]/30"
            >
              <LogIn size={13} /> Sign in
            </Link>
          )}

          <button
            ref={mobileButtonRef}
            type="button"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white !text-[#101217] shadow-xs transition hover:border-[#101217]/30"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls={mobileNavId}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id={mobileNavId}
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-73px)] overflow-y-auto overscroll-contain border-t border-[#E5E7EB] bg-white p-4 shadow-2xl lg:hidden"
        >
          <div className="space-y-2">
            {NAV_MENUS.map((group) => {
              const expanded = mobileGroup === group.key;
              return (
                <div
                  key={group.key}
                  className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FAFAF8]"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setMobileGroup(expanded ? null : group.key)}
                    className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left text-sm font-bold !text-[#101217]"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      size={16}
                      className={`text-[#6B7280] transition-transform duration-200 ${
                        expanded ? "rotate-180 text-[#FB6107]" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-200 ease-out ${
                      expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="space-y-1 border-t border-[#E5E7EB] bg-white p-2">
                        {group.items.map((item) => {
                          const active = activeRoute === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium no-underline transition ${
                                active
                                  ? "bg-[#FB6107]/10 !text-[#FB6107] font-semibold"
                                  : "!text-[#101217] hover:bg-[#FAFAF8]"
                              }`}
                            >
                              <span>{item.title}</span>
                              {active ? <span className="h-1.5 w-1.5 rounded-full bg-[#FB6107]" /> : null}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid gap-2.5 border-t border-[#E5E7EB] pt-4">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/#tutorial"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#5271FF]/25 bg-[#5271FF]/10 px-3 text-xs font-bold !text-[#5271FF]"
              >
                <PlayCircle size={15} /> Tutorial
              </Link>
              <Link
                href="/workspace"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#FB6107] px-3 text-xs font-bold !text-white shadow-xs"
              >
                {user ? "Workspace" : "Start nesting"} <ArrowUpRight size={14} />
              </Link>
            </div>
            {user ? (
              <Link
                href="/account"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center justify-center gap-2.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-4 text-xs font-bold !text-[#101217]"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#101217] font-mono text-[10px] font-extrabold text-white">
                  {userInitials}
                </span>
                Account settings
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-bold !text-[#101217]"
                >
                  <LogIn size={14} /> Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-full bg-[#101217] px-4 text-xs font-bold !text-white"
                >
                  Sign up free
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <footer className="relative overflow-hidden bg-[#0E1014] text-white">
      {/* Warm ambient top glow + crisp hairline divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FB6107]/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(55%_60%_at_50%_0%,rgba(251,97,7,0.09),transparent)]"
      />

      <div className="dn-wrap relative z-10 pt-16 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.45fr_2fr] lg:gap-16">
          {/* Brand Column */}
          <div className="flex flex-col items-start justify-between gap-7">
            <div className="space-y-4">
              <Link
                href="/"
                aria-label="DottNest Home"
                className="inline-flex w-fit items-center rounded-xl bg-white px-3.5 py-2 shadow-sm transition hover:opacity-90"
              >
                <Image
                  src="/dottnest-wordmark.png"
                  alt="DottNest"
                  width={136}
                  height={20}
                  className="block h-auto w-[136px]"
                />
              </Link>
              <p className="max-w-xs text-sm leading-relaxed text-white/60">
                {BRAND.tagline} True-shape browser vector nesting for laser cutting and CNC sheets.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-white/30 hover:bg-white/10"
              >
                <span>A product by</span>
                <Image src="/onedott-logo-dark.png" alt="OneDott" width={72} height={22} />
              </a>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6F36B]/25 bg-[#C6F36B]/10 px-3 py-1.5 font-mono text-[11px] font-medium text-[#C6F36B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C6F36B]" />
                Browser-Local
              </span>
            </div>
          </div>

          {/* 4-Column Link Matrix */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
            <div className="flex flex-col gap-3 text-sm">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                Product
              </div>
              <Link href="/#features" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                Features
              </Link>
              <Link href="/#workflow" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                How it works
              </Link>
              <Link href="/#formats" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                File formats
              </Link>
              <Link
                href="/workspace"
                className="inline-flex w-fit items-center gap-1 font-semibold text-[#FB6107] transition hover:translate-x-0.5 hover:text-[#ff7a2e]"
              >
                Start nesting <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                Solutions
              </div>
              <Link href="/use-cases/sign-making" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                Sign making
              </Link>
              <Link href="/use-cases/laser-cutting" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                Laser cutting
              </Link>
              <Link href="/use-cases/cnc-fabrication" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                CNC fabrication
              </Link>
              <Link href="/use-cases/makers" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                Makers &amp; studios
              </Link>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                Resources
              </div>
              <Link href="/help" className="w-fit text-white/75 transition hover:translate-x-0.5 hover:text-white">
                Help center
              </Link>
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="w-fit cursor-pointer border-0 bg-transparent p-0 text-left text-sm text-white/75 transition hover:translate-x-0.5 hover:text-white"
              >
                Send feedback
              </button>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                Company
              </div>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 text-white/75 transition hover:translate-x-0.5 hover:text-white"
              >
                <InstagramIcon size={13} /> {BRAND.instagramHandle}
              </a>
              <a
                href={`mailto:${BRAND.contactEmail}`}
                className="inline-flex w-fit items-center gap-1.5 break-all text-white/75 transition hover:translate-x-0.5 hover:text-white"
              >
                <Mail size={13} className="shrink-0" /> {BRAND.contactEmail}
              </a>
            </div>
          </div>
        </div>

        {/* Hairline Legal Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/45 sm:flex-row sm:items-center">
          <span>
            © {year} {BRAND.publisherName}. {BRAND.productName} v{BRAND.version}
          </span>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-white/65 transition hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="text-white/65 transition hover:text-white">
              Terms
            </Link>
          </div>
        </div>

        {/* Signature Gradient-Faded Display Watermark */}
        <div
          aria-hidden="true"
          className="-mb-2 mt-4 select-none overflow-hidden text-center font-black leading-[0.82] tracking-[-0.06em] sm:-mb-5 md:-mb-7"
          style={{ fontSize: "clamp(3.25rem, 19vw, 15.5rem)" }}
        >
          <span className="bg-gradient-to-b from-white/[0.13] via-white/[0.04] to-transparent bg-clip-text text-transparent">
            DottNest
          </span>
        </div>
      </div>

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </footer>
  );
}
