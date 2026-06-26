"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
Card,
CardContent,
CardDescription,
CardHeader,
CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";

import { Brain, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
const router = useRouter();

const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState("");

const [formData, setFormData] = useState({
email: "",
password: "",
});

const handleSubmit = async (e: React.FormEvent) => {
e.preventDefault();
setError("");
setIsLoading(true);

try {
  const { data, error: authError } =
    await supabase.auth.signInWithPassword({
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
    });

  if (authError) {
    throw authError;
  }

  if (!data.user) {
    throw new Error("Login failed");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profileError) {
    throw profileError;
  }

  console.log("PROFILE:", profile);

  if (profile?.role === "researcher") {
    router.replace("/researcher");
  } else {
    router.replace("/admin");
  }

  router.refresh();
} catch (error) {
  console.error(error);

  if (error instanceof Error) {
    setError(error.message);
  } else {
    setError("Login failed");
  }
} finally {
  setIsLoading(false);
}
};

return (
 <div className="min-h-screen bg-gradient-to-b from-background via-background to-card flex items-center justify-center px-4"> <div className="w-full max-w-md">
    <Link href="/" className="flex items-center gap-2 mb-8">
      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
        <Brain className="w-5 h-5 text-black" />
      </div>
      <span className="text-lg font-bold">
        ParkinsonML
      </span>
    </Link>

    <Card>
      <CardHeader>
        <CardTitle>Welcome Back</CardTitle>
        <CardDescription>
          Sign in to your account
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  email: e.target.value,
                })
              }
              required
            />
          </div>

          <div>
            <Label>Password</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  password: e.target.value,
                })
              }
              required
            />
          </div>

          {error && (
            <div className="text-red-500 text-sm">
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full text-black hover:bg-black hover:text-white"
            disabled={isLoading}
          >
            {isLoading ? "Signing In..." : "Sign In"}
            {!isLoading && (
              <ArrowRight className="ml-2 h-4 w-4" />
            )}
          </Button>

        </form>

        <div className="mt-4 text-sm text-center">
          <p>Don't have an account?</p>
          <Link
            href="/auth/register"
            className="text-primary hover:underline"
          >
            Create account
          </Link>
        </div>

      </CardContent>
    </Card>

  </div>
</div>

);
}
