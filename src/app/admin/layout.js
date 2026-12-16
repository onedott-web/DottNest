import { getPageMetadata } from "@/config/brand";
import { requireAdmin } from "@/lib/auth/guards";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata = getPageMetadata({
  title: "Admin Console | DottNest",
  description: "DottNest administrative console for managing users, plans, and shared Gmail seats.",
  pathname: "/admin",
  noindex: true,
});

export default async function AdminLayout({ children }) {
  const { profile } = await requireAdmin("/admin");
  return <AdminShell adminEmail={profile?.email || ""}>{children}</AdminShell>;
}
