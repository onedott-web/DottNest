import { ok } from "@/lib/apiResponse";
import { getAuthUser, recordUserActivity } from "@/lib/auth/guards";

export async function POST(request) {
  try {
    const user = await getAuthUser();
    if (user) {
      await recordUserActivity({
        userId: user.id,
        event: "LOGOUT",
        provider: user.app_metadata?.provider || "email",
        userAgent: request.headers.get("user-agent"),
      });
    }
    return ok({ loggedOut: true });
  } catch {
    return ok({ loggedOut: true });
  }
}
