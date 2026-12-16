import AdminUserDetailView from "@/components/admin/AdminUserDetailView";

export default async function AdminUserDetailPage({ params }) {
  const { id } = await params;
  return <AdminUserDetailView userId={id} />;
}
