"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, LogIn, LogOut, Mail, Menu, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import FeedbackModal from "@/components/shared/FeedbackModal";
import ConfirmLogoutModal from "@/components/shared/ConfirmLogoutModal";

function InstagramIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function PublicHeader({ activeRoute = "/" }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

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
      // Public pages remain usable if Supabase client env vars are absent
    }

    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      setUser(null);
      setMobileOpen(false);
      setLogoutConfirmOpen(false);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="dn-header">
      <div className="dn-wrap dn-header-inner">
        <div className="dn-brand-group">
          <Link href="/" className="dn-brand" aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark.png"
              alt="DottNest"
              width={180}
              height={25}
              className="dn-wordmark"
              priority
            />
          </Link>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dn-by-onedott"
            aria-label="by OneDott on Instagram"
          >
            <span>by</span>
            <Image src="/onedott-logo.png" alt="OneDott" width={84} height={22} priority />
          </a>
        </div>

        <nav className="dn-nav" aria-label="Main navigation">
          <Link className="dn-nav-link" href="/#features">
            Features
          </Link>
          <Link className="dn-nav-link" href="/#workflow">
            How it works
          </Link>
          <Link className={`dn-nav-link ${activeRoute === "/help" ? "is-active" : ""}`} href="/help">
            Help
          </Link>
          <div className="dn-nav-actions">
            {user ? (
              <button
                type="button"
                className="dn-btn dn-btn-secondary dn-btn-sm dn-auth-btn"
                onClick={() => setLogoutConfirmOpen(true)}
                disabled={signingOut}
              >
                <LogOut size={14} aria-hidden="true" />
                <span>{signingOut ? "Logging out…" : "Log out"}</span>
              </button>
            ) : (
              <Link className="dn-btn dn-btn-secondary dn-btn-sm dn-auth-btn" href="/login">
                <LogIn size={14} aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
            <Link className="dn-btn dn-btn-primary dn-btn-sm" href="/workspace">
              Open workspace <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>

        <button
          type="button"
          className="dn-mobile-toggle"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="dn-mobile-menu">
          <div className="dn-wrap dn-mobile-menu-inner">
            <Link href="/#features" onClick={() => setMobileOpen(false)}>
              Features
            </Link>
            <Link href="/#workflow" onClick={() => setMobileOpen(false)}>
              How it works
            </Link>
            <Link href="/help" onClick={() => setMobileOpen(false)}>
              Help
            </Link>
            <Link className="dn-btn dn-btn-primary" href="/workspace" onClick={() => setMobileOpen(false)}>
              Open workspace <ArrowUpRight size={15} />
            </Link>
            {user ? (
              <button
                type="button"
                className="dn-btn dn-btn-secondary dn-auth-btn"
                onClick={() => setLogoutConfirmOpen(true)}
                disabled={signingOut}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>{signingOut ? "Logging out…" : "Log out"}</span>
              </button>
            ) : (
              <Link className="dn-btn dn-btn-secondary dn-auth-btn" href="/login" onClick={() => setMobileOpen(false)}>
                <LogIn size={15} aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
      )}
      <ConfirmLogoutModal
        open={logoutConfirmOpen}
        loading={signingOut}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={handleSignOut}
      />
    </header>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <footer className="dn-footer">
      <div className="dn-wrap dn-footer-grid">
        <div className="dn-footer-brand">
          <Link href="/" className="dn-footer-logo-pill" aria-label="DottNest Home">
            <Image
              src="/dottnest-wordmark-on-orange.png"
              alt="DottNest"
              width={178}
              height={24}
              className="dn-wordmark"
            />
          </Link>
          <p>True-shape browser vector nesting for laser cutting and CNC sheets.</p>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dn-footer-attrib"
            aria-label="A product by OneDott on Instagram"
          >
            <span>A product by</span>
            <Image src="/onedott-logo-dark.png" alt="OneDott" width={92} height={28} />
          </a>
        </div>

        <div className="dn-footer-col">
          <b>Product</b>
          <Link href="/#features">Features</Link>
          <Link href="/#workflow">Workflow</Link>
          <Link href="/workspace">Workspace</Link>
        </div>

        <div className="dn-footer-col">
          <b>Resources</b>
          <Link href="/help">Help Center</Link>
          <Link href="/help#shortcuts">Shortcuts</Link>
          <Link href="/#formats">Formats</Link>
          <Link href="/account">Account</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            style={{
              border: 0,
              background: "transparent",
              padding: 0,
              color: "inherit",
              font: "inherit",
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            Send feedback
          </button>
        </div>

        <div className="dn-footer-col">
          <b>{BRAND.publisherName}</b>
          {BRAND.instagramUrl && BRAND.instagramHandle && (
            <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">
              <InstagramIcon size={13} /> {BRAND.instagramHandle} <ArrowUpRight size={12} />
            </a>
          )}
          {BRAND.contactEmail && (
            <a href={`mailto:${BRAND.contactEmail}`}>
              <Mail size={13} /> {BRAND.contactEmail}
            </a>
          )}
        </div>
      </div>

      <div className="dn-wrap dn-footer-bottom">
        <span>
          © {year} {BRAND.publisherName}. {BRAND.productName} v{BRAND.version}
        </span>
        <span>Local-first browser geometry · Always verify cut paths in CAM</span>
      </div>
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </footer>
  );
}
