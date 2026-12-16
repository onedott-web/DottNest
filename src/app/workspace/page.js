import { getActiveProfile } from "@/lib/auth/guards";
import WorkspaceView from "@/components/workspace/WorkspaceView";

export default async function WorkspacePage() {
  const { user, profile } = await getActiveProfile();
  return (
    <WorkspaceView
      userId={user?.id || ""}
      userEmail={profile?.email || user?.email || ""}
      userRole={profile?.role || "USER"}
    />
  );
}
