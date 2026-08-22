import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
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
      console.error("[create-doctor] Caller verification error:", callerError);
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
      console.error("[create-doctor] Forbidden role attempt:", callerProfile?.role);
      return new Response(
        JSON.stringify({ error: "Forbidden. Only authorized Admin accounts can create Doctor accounts." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Parse request payload and sanitize email
    const body = await req.json();
    const cleanEmail = (body.email || "").trim().toLowerCase();
    const {
      password,
      full_name,
      phone,
      department_id,
      specialization,
      qualification,
      experience_years,
      consultation_fee,
      working_hours,
      is_available,
    } = body;

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: `Email address "${body.email}" is invalid.` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!password || !full_name || !specialization || !department_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields (Full Name, Password, Department, Specialization)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 5. Initialize Admin Client with service_role key
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    // 6. Create Auth User using Admin API
    console.log(`[create-doctor] Creating Auth user for email: ${cleanEmail}`);
    const { data: authUser, error: createAuthError } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        role: "Doctor",
        phone: phone || "",
      },
    });

    if (createAuthError || !authUser?.user) {
      console.error("[create-doctor] Supabase Auth creation error:", createAuthError);
      return new Response(
        JSON.stringify({ error: createAuthError?.message || "Failed to create doctor Auth account." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const newUserId = authUser.user.id;

    // 7. Create/Update public.profiles record
    const { error: insertProfileError } = await adminClient
      .from("profiles")
      .upsert({
        id: newUserId,
        full_name,
        email: cleanEmail,
        phone: phone || null,
        role: "Doctor",
      });

    if (insertProfileError) {
      console.error("[create-doctor] Profiles insert error:", insertProfileError);
      await adminClient.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: `Failed to create profile: ${insertProfileError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 8. Create public.doctors record
    const { data: doctorRecord, error: insertDoctorError } = await adminClient
      .from("doctors")
      .insert([
        {
          profile_id: newUserId,
          full_name,
          department_id,
          specialization,
          qualification: qualification || "",
          experience_years: Number(experience_years || 0),
          consultation_fee: Number(consultation_fee || 0),
          is_available: is_available !== undefined ? is_available : true,
          working_hours: working_hours || "08:00 AM - 04:00 PM",
          phone: phone || null,
          email: cleanEmail,
        },
      ])
      .select("*, departments(id, name, code)")
      .single();

    if (insertDoctorError) {
      console.error("[create-doctor] Doctors table insert error:", insertDoctorError);
      await adminClient.from("profiles").delete().eq("id", newUserId);
      await adminClient.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: `Failed to create doctor record: ${insertDoctorError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[create-doctor] Successfully created doctor: ${doctorRecord.id}`);

    // 9. Return success payload
    return new Response(
      JSON.stringify({
        success: true,
        message: "Doctor created successfully.",
        doctor: doctorRecord,
        auth_user_id: newUserId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("[create-doctor] Unexpected server error:", err);
    return new Response(
      JSON.stringify({ error: err?.message || "Internal server error during doctor creation." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
