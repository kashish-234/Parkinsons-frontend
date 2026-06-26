'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function RegisterPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    institution: '',
    password: '',
    confirmPassword: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      const email = formData.email.trim().toLowerCase();

      const { data, error } = await supabase.auth.signUp({
        email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
          },
        },
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("User creation failed");
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: data.user.id,
          role: "researcher",
        });

      if (profileError) throw profileError;

      // Verify that Supabase returned an authenticated session
      if (!data.session) {
        throw new Error("Registration succeeded but no session was created.");
      }

      setStep("success");

      // Give the browser a moment to persist the auth cookies
      setTimeout(() => {
        router.replace("/researcher");
        router.refresh();
      }, 1000);

    } catch (error) {
      console.error("REGISTER ERROR:", error);

      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Registration failed");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex bg-gradient-to-br from-purple-200 via-[oklch(64.596%_0.11416_302.964)] to-slate-500 items-center justify-center px-4 py-4 h-min-screen">
      
      <div className="w-full max-w-5xl max-h-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="grid lg:grid-cols-2 min-h-screen">
          {/* Left Side - Form */}
          <div className="p-8">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center  mb-12">
             <div className="w-15 h-15 rounded">
               <Image
                src="/favicon.png"
                alt="ParkinsonML Logo"
                width={80}
                height={80} />
            </div>
            <span className="font-bold text-xl">ParkinsonML</span>
          </Link>

          {step === 'form' ? (
            <>
              {/* Form Header */}
              <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900 mb-2">Create Account</h1>
                <p className="text-slate-600">
                  Already have an account?{' '}
                  <Link href="/auth/login" className="font-semibold text-[oklch(64.596%_0.11416_302.964)] hover:underline">
                    Sign in
                  </Link>
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">Full Name</Label>
                  <Input
                    type="text"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value,})}
                    required
                    className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Email */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">E-mail</Label>
                  <Input
                    type="email"
                    placeholder="example@gmail.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value.trim(), })}
                    required
                    className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Institution */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">Institution</Label>
                  <Input
                    type="text"
                    placeholder="Your Institution"
                    value={formData.institution}
                    onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                    required
                    className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Password */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">Password</Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      required
                      className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded">
                    {error}
                  </div>
                )}

                {/* Create Account Button */}
                <Button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg transition-colors mt-6"
                  disabled={isLoading}
                >
                  {isLoading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>

              {/* Divider */}
              {/* <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
              </div> */}

              {/* Social Signup
              <div className="space-y-3">
                <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  Continue with Google
                </button>
                <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  Continue with Facebook
                </button>
              </div> */}
            </>
          ) : (
            // Success Screen
            <div className="text-center space-y-6 py-12 min-h-screen">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Account Created!</h2>
                <p className="text-slate-600">Redirecting to your dashboard...</p>
              </div>
            </div>
          )}
        </div>
        <div className="relative py-2">
          <Image
            src="/website_login.png"
            alt="Parkinson's awareness"
            width={800}
            height={800}
            className="w-full max-w-md h-auto object-contain border-black border-5 rounded-3xl"
            priority
          />
        </div>
        </div>
          
      </div>
      </div>
  )
}
