import { getPageMetadata } from "@/config/brand";
import LoginView from "@/components/auth/LoginView";

export const metadata = getPageMetadata({
  title: "Sign in | DottNest",
  description: "Sign in to access your DottNest laser cutting workspace.",
  pathname: "/login",
  noindex: true,
});

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = typeof params?.next === "string" ? params.next : "/workspace";
  const initialError = typeof params?.error === "string" ? params.error : "";
  return <LoginView nextPath={nextPath} initialError={initialError} />;
}
