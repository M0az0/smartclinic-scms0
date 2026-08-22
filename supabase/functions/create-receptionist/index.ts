import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    // 1. Verify Authorization Header (Caller JWT)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization token header." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Initialize Supabase client with caller JWT to verify identity
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: caller }, error: callerError } = await userClient.auth.getUser();
    if (callerError || !caller) {
      return new Response(
        JSON.stringify({ error: "Unauthorized caller. Invalid authentication session token." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Verify caller role in public.profiles is 'Admin'
    const { data: callerProfile, error: profileError } = await userClient
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (profileError || callerProfile?.role !== "Admin") {
      return new Response(
        JSON.stringify({ error: "Forbidden. Only authorized Admin accounts can create Receptionist accounts." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Parse request payload and sanitize email
    const body = await req.json();
    const cleanEmail = (body.email || "").trim().toLowerCase();
    const { password, full_name, phone } = body;

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: `Email address "${body.email}" is invalid.` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!password || !full_name) {
      return new Response(
        JSON.stringify({ error: "Missing required fields (Full Name, Password)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 5. Initialize Admin Client with service_role key (server-side execution ONLY)
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    // 6. Create Auth User using Admin API with email_confirm: true (NO confirmation email sent)
    const { data: authUser, error: createAuthError } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        role: "Receptionist",
        phone: phone || "",
      },
    });

    if (createAuthError || !authUser?.user) {
      return new Response(
        JSON.stringify({ error: createAuthError?.message || "Failed to create receptionist Auth account." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const newUserId = authUser.user.id;

    // 7. Create/Update public.profiles record
    const { data: profileRecord, error: insertProfileError } = await adminClient
      .from("profiles")
      .upsert({
        id: newUserId,
        full_name,
        email: cleanEmail,
        phone: phone || null,
        role: "Receptionist",
      })
      .select()
      .single();

    if (insertProfileError) {
      // Rollback Auth user if profile creation fails
      await adminClient.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: `Failed to create receptionist profile: ${insertProfileError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 8. Return success payload
    return new Response(
      JSON.stringify({
        success: true,
        message: "Receptionist created successfully.",
        profile: profileRecord,
        auth_user_id: newUserId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || "Internal server error during receptionist creation." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
