import { redirect } from "next/navigation";
import { BRAND, getPageMetadata } from "@/config/brand";
import { getActiveProfile } from "@/lib/auth/guards";
import AccountView from "@/components/account/AccountView";

export const metadata = getPageMetadata({
  title: `Account Settings — ${BRAND.productName}`,
  description: `Manage your ${BRAND.productName} profile and security settings.`,
  pathname: "/account",
  noindex: true,
});

export default async function AccountPage() {
  const { user, profile } = await getActiveProfile();
  if (!user || !profile || profile.deletedAt) {
    redirect("/login?next=/account");
  }

  return <AccountView profile={profile} />;
}
