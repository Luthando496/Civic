import { getViewer } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

export type ViewerContext = {
  signedIn: boolean;
  /** This report was written by the signed-in person. */
  isOwner: boolean;
  /** The signed-in person has already confirmed it. */
  hasConfirmed: boolean;
};

/**
 * What the signed-in person can do on a report. Both lookups use their own
 * login, so the database only returns rows they are allowed to see: their own
 * confirmation, and the report row only if it is theirs (or they are staff).
 */
export async function getViewerContext(reportId: string): Promise<ViewerContext> {
  const viewer = await getViewer();
  if (!viewer) return { signedIn: false, isOwner: false, hasConfirmed: false };

  const supabase = await createSessionClient();
  const [confirmation, report] = await Promise.all([
    supabase.from("report_confirmations").select("report_id").eq("report_id", reportId).eq("user_id", viewer.id).maybeSingle(),
    supabase.from("reports").select("reporter_id").eq("id", reportId).maybeSingle(),
  ]);

  return {
    signedIn: true,
    isOwner: report.data?.reporter_id === viewer.id,
    hasConfirmed: confirmation.data !== null,
  };
}
