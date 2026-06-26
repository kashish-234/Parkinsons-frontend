"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Auth error:", error.message);
        router.push("/auth/login");
        return;
      }

      if (!data.session) {
        router.push("/auth/login");
        return;
      }

      // session exists → go to root (middleware will handle role)
      router.push("/");
    };

    handleAuth();
  }, [router]);

  return (
    <div style={{ padding: "2rem" }}>
      Completing sign in...
    </div>
  );
}