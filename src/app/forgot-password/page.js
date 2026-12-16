import { getPageMetadata } from "@/config/brand";
import ForgotPasswordView from "@/components/auth/ForgotPasswordView";

export const metadata = getPageMetadata({
  title: "Forgot password | DottNest",
  description: "Reset your DottNest account password.",
  pathname: "/forgot-password",
  noindex: true,
});

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
