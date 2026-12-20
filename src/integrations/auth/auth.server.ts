// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/",
      hooks: {
        session: {
          create: {
            // Runs on every sign-in: keeps the profile in sync and applies an unused admin invitation.
            before: async ({ user }) => {
              try {
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
                const { error } = await supabaseAdmin.from("profiles").upsert(
                  { user_id: user.id, display_name: user.name ?? null, email: user.email ?? null },
                  { onConflict: "user_id" },
                );
                if (error) console.error("Could not sync profile", error);
                if (!user.email) return;
                const { data: invitation } = await supabaseAdmin
                  .from("invitations")
                  .select("id, role")
                  .is("used_at", null)
                  .eq("email", user.email.trim().toLowerCase())
                  .maybeSingle();
                if (!invitation) return;
                const { error: roleError } = await supabaseAdmin
                  .from("user_roles")
                  .upsert(
                    { user_id: user.id, role: invitation.role },
                    { onConflict: "user_id,role", ignoreDuplicates: true },
                  );
                if (roleError) {
                  console.error("Could not grant invited role", roleError);
                  return;
                }
                await supabaseAdmin
                  .from("invitations")
                  .update({ used_at: new Date().toISOString() })
                  .eq("id", invitation.id);
              } catch (error) {
                console.error("Sign-in hook failed", error);
              }
            },
          },
        },
      },
    });
  }
  return instance;
}
