import { getPageMetadata } from "@/config/brand";
import SignupView from "@/components/auth/SignupView";

export const metadata = getPageMetadata({
  title: "Create account | DottNest",
  description: "Create a DottNest account with email verification or Google sign-in.",
  pathname: "/signup",
  noindex: true,
});

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = typeof params?.next === "string" ? params.next : "/workspace";
  return <SignupView nextPath={nextPath} />;
}
