import { getActiveProfile } from "@/lib/auth/guards";
import WorkspaceView from "@/components/workspace/WorkspaceView";

export default async function WorkspacePage() {
  const { user, profile } = await getActiveProfile();
  return (
    <WorkspaceView
      userId={user?.id || ""}
      userEmail={profile?.email || user?.email || ""}
      userName={user?.user_metadata?.full_name || user?.user_metadata?.name || profile?.fullName || ""}
      userRole={profile?.role || "USER"}
    />
  );
}
