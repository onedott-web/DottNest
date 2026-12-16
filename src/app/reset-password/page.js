import { getPageMetadata } from "@/config/brand";
import ResetPasswordView from "@/components/auth/ResetPasswordView";

export const metadata = getPageMetadata({
  title: "Set new password | DottNest",
  description: "Set a new password for your DottNest account.",
  pathname: "/reset-password",
  noindex: true,
});

export default function ResetPasswordPage() {
  return <ResetPasswordView />;
}
