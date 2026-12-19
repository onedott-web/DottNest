import Link from "next/link";

export default function WorkspaceProfileLink({ name = "", email = "" }) {
  const label = name || email || "Account";
  const parts = String(name || email).trim().split(/[\s.@_-]+/).filter(Boolean);
  const initials = (parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : parts[0]?.slice(0, 2) || "DN").toUpperCase();

  return (
    <Link
      href="/account"
      className="phase2-profile-avatar"
      aria-label={`Account settings (${label})`}
      title={`Account settings: ${label}`}
    >
      <span aria-hidden="true">{initials}</span>
    </Link>
  );
}
