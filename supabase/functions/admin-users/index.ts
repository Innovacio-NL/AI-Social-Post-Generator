import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function serviceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

async function getAdminCaller(req: Request) {
  const authHeader = req.headers.get("Authorization") ?? "";
  const accessToken = authHeader.match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!accessToken) return null;

  const callerClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
  );
  const { data, error } = await callerClient.auth.getUser(accessToken);
  if (error || !data.user) return null;

  const { data: currentUserData, error: currentUserError } = await serviceClient().auth.admin.getUserById(data.user.id);
  if (currentUserError || !currentUserData.user || currentUserData.user.app_metadata?.role !== "admin") return null;
  return currentUserData.user;
}

async function listAllUsers(adminClient: ReturnType<typeof serviceClient>) {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

function publicUser(user: { id: string; email?: string; created_at: string; last_sign_in_at?: string | null; app_metadata?: Record<string, unknown> }) {
  return {
    id: user.id,
    email: user.email ?? "",
    created_at: user.created_at,
    last_sign_in_at: user.last_sign_in_at ?? null,
    role: user.app_metadata?.role === "admin" ? "admin" : "user",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const caller = await getAdminCaller(req);
    if (!caller) return respond({ error: "Unauthorized" }, 401);

    const adminClient = serviceClient();
    const body = await req.json();
    const action = body.action;

    if (action === "list") {
      const users = await listAllUsers(adminClient);
      return respond({ users: users.map(publicUser) });
    }

    if (action === "create") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!email || !email.includes("@") || password.length < 8 || password.length > 128) {
        return respond({ error: "Enter a valid email address and a password of 8 to 128 characters." }, 400);
      }

      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "user" },
      });
      if (error || !data.user) {
        console.error("Admin user creation failed", error);
        return respond({ error: "The user could not be created. The email address may already be in use." }, 400);
      }
      return respond({ user: publicUser(data.user) }, 201);
    }

    if (action === "set_role") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      const role = body.role === "admin" ? "admin" : body.role === "user" ? "user" : "";
      if (!userId || !role) return respond({ error: "Invalid user or role." }, 400);

      const { data: targetData, error: targetError } = await adminClient.auth.admin.getUserById(userId);
      const target = targetData.user;
      if (targetError || !target) return respond({ error: "User not found." }, 404);

      if (role === "user" && target.id === caller.id) {
        return respond({ error: "You cannot remove your own admin access." }, 400);
      }

      const targetWasAdmin = target.app_metadata?.role === "admin";
      if (role === "user" && targetWasAdmin) {
        const users = await listAllUsers(adminClient);
        const adminCount = users.filter((user) => user.app_metadata?.role === "admin").length;
        if (adminCount <= 1) return respond({ error: "At least one admin account must remain." }, 400);
      }

      const { data: updatedData, error: updateError } = await adminClient.auth.admin.updateUserById(
        target.id,
        { app_metadata: { ...(target.app_metadata ?? {}), role } },
      );
      if (updateError || !updatedData.user) {
        console.error("Admin role update failed", updateError);
        return respond({ error: "The user role could not be changed." }, 400);
      }
      return respond({ user: publicUser(updatedData.user) });
    }

    if (action === "delete_user") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      if (!userId) return respond({ error: "Invalid user." }, 400);

      if (userId === caller.id) {
        return respond({ error: "You cannot delete your own account." }, 400);
      }

      const { data: targetData, error: targetError } = await adminClient.auth.admin.getUserById(userId);
      const target = targetData.user;
      if (targetError || !target) return respond({ error: "User not found." }, 404);

      if (target.app_metadata?.role === "admin") {
        const users = await listAllUsers(adminClient);
        const adminCount = users.filter((user) => user.app_metadata?.role === "admin").length;
        if (adminCount <= 1) return respond({ error: "At least one admin account must remain." }, 400);
      }

      // Delete the user's content first: drafts, topics and per-user settings.
      const { error: draftsError } = await adminClient
        .from("post_drafts")
        .delete()
        .eq("user_id", userId);
      if (draftsError) {
        console.error("Admin user deletion failed (drafts)", draftsError);
        return respond({ error: "The user could not be deleted. Please try again." }, 500);
      }

      const { error: topicsError } = await adminClient
        .from("research_topics")
        .delete()
        .eq("user_id", userId);
      if (topicsError) {
        console.error("Admin user deletion failed (topics)", topicsError);
        return respond({ error: "The user could not be deleted. Please try again." }, 500);
      }

      const { error: settingsError } = await adminClient
        .from("prompt_settings")
        .delete()
        .eq("user_id", userId);
      if (settingsError) {
        console.error("Admin user deletion failed (settings)", settingsError);
        return respond({ error: "The user could not be deleted. Please try again." }, 500);
      }

      const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
      if (deleteError) {
        console.error("Admin user deletion failed (account)", deleteError);
        return respond({ error: "The user could not be deleted. Please try again." }, 500);
      }

      return respond({ deletedId: userId });
    }

    return respond({ error: "Invalid action." }, 400);
  } catch (error) {
    console.error("admin-users failed", error);
    return respond({ error: "The admin action could not be completed." }, 500);
  }
});
