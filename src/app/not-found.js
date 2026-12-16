import NotFoundView from "@/components/legal/NotFoundView";

export const metadata = {
  title: "Page Not Found — DottNest",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundView />;
}
