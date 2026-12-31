// AXIOM — Mobile Push Notification Edge Function
// Authorizes either service-role triggers/webhooks or verified relationship-scoped callers.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function timingSafeEquals(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method Not Allowed. Use POST." }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error: missing Supabase credentials." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const authHeader = req.headers.get("Authorization") || "";
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = bearerMatch ? bearerMatch[1].trim() : "";

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Missing Bearer token." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let bodyPayload: Record<string, any> = {};
    try {
      bodyPayload = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Bad Request: Invalid JSON body." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const targetUserId = typeof bodyPayload["user_id"] === "string" ? bodyPayload["user_id"].trim() : "";
    const title = typeof bodyPayload["title"] === "string" ? bodyPayload["title"] : "";
    const body = typeof bodyPayload["body"] === "string" ? bodyPayload["body"] : "";
    const data = bodyPayload["data"];

    if (!targetUserId || !title || !body) {
      return new Response(
        JSON.stringify({ error: "Bad Request: user_id, title, and body are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const isServiceCaller = timingSafeEquals(token, supabaseServiceRoleKey);

    if (!isServiceCaller) {
      const { data: { user: callerUser }, error: authErr } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !callerUser) {
        return new Response(
          JSON.stringify({ error: "Unauthorized: Invalid or expired authentication token." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: callerProfile } = await supabaseAdmin
        .from("users")
        .select("role, is_active, status")
        .eq("id", callerUser.id)
        .maybeSingle();

      if (callerProfile?.is_active === false || callerProfile?.status === "deactivated") {
        return new Response(
          JSON.stringify({ error: "Forbidden: Account is deactivated." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const isSelf = callerUser.id === targetUserId;
      const isAdmin = callerProfile?.role === "admin";
      let isAuthorizedPeer = isSelf || isAdmin;

      if (!isAuthorizedPeer) {
        // Check verified mentorship connection
        const { data: conn } = await supabaseAdmin
          .from("connections")
          .select("id")
          .or(
            `and(requester_id.eq.${callerUser.id},receiver_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},receiver_id.eq.${callerUser.id})`
          )
          .limit(1);

        if (conn && conn.length > 0) {
          isAuthorizedPeer = true;
        }
      }

      if (!isAuthorizedPeer) {
        // Check shared conversation room membership
        const { data: callerRooms } = await supabaseAdmin
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", callerUser.id);

        const roomIds = (callerRooms || []).map((r: any) => r.conversation_id).filter(Boolean);
        if (roomIds.length > 0) {
          const { data: shared } = await supabaseAdmin
            .from("conversation_members")
            .select("conversation_id")
            .eq("user_id", targetUserId)
            .in("conversation_id", roomIds)
            .limit(1);

          if (shared && shared.length > 0) {
            isAuthorizedPeer = true;
          }
        }
      }

      if (!isAuthorizedPeer && callerProfile?.role === "recruiter") {
        // Recruiter notifying a candidate who applied to their company
        const { data: appliedOk } = await supabaseAdmin.rpc("has_candidate_applied_to_recruiter", {
          p_student_id: targetUserId,
          p_student_user_id: targetUserId,
          p_recruiter_user_id: callerUser.id,
        });
        if (appliedOk === true) {
          isAuthorizedPeer = true;
        }
      }

      if (!isAuthorizedPeer) {
        return new Response(
          JSON.stringify({ error: "Forbidden: Not authorized to send push notifications to this user." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const { data: tokens, error } = await supabaseAdmin
      .from("mobile_push_tokens")
      .select("token")
      .eq("user_id", targetUserId);

    if (error) {
      throw error;
    }

    if (!tokens || tokens.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No tokens found for user" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const messages = tokens.map((t: any) => ({
      to: t.token,
      sound: "default",
      title,
      body,
      data: data || {},
    }));

    const expoRes = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });

    const expoData = await expoRes.json();

    return new Response(
      JSON.stringify({ success: true, expoData }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || "Failed to dispatch push notification." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
