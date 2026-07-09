'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Check, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/apiClient';

const schema = z.object({
  displayName: z.string().min(1, 'Full name is required').max(60),
  username: z.string().min(3, 'At least 3 characters').max(30)
    .regex(/^[a-z0-9_-]+$/, 'Lowercase letters, numbers, _ and - only'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'One uppercase letter required')
    .regex(/[0-9]/, 'One number required'),
});
type RegisterForm = z.infer<typeof schema>;

const passwordRules = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
];

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [password, setPassword] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<RegisterForm>({ resolver: zodResolver(schema) });

  async function onSubmit(data: RegisterForm) {
    setApiError('');
    try {
      const res = await apiClient.post('/auth/register', data);
      setAuth(res.data.data.user, res.data.data.accessToken);
      router.push('/dashboard');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; errors?: Array<{ field: string; message: string }> } } };
      // Show specific validation errors if available
      if (e.response?.data?.errors?.length) {
        setApiError(e.response.data.errors.map((er) => er.message).join('. '));
      } else {
        setApiError(e.response?.data?.message || 'Registration failed. Please try again.');
      }
    }
  }

  const strength = passwordRules.filter((r) => r.test(password)).length;
  const strengthColor = strength === 0 ? 'bg-gray-200' : strength === 1 ? 'bg-red-400' : strength === 2 ? 'bg-yellow-400' : 'bg-green-500';

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-violet-600 to-indigo-700 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <span className="text-xl font-semibold tracking-tight">TaskFlow</span>
        </div>

        <div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Start building.<br />Stay organized.
          </h1>
          <p className="text-indigo-200 text-lg mb-10">
            Join TaskFlow and manage your projects with Kanban boards, real-time updates, and team collaboration.
          </p>
          <div className="space-y-3">
            {[
              'Drag-and-drop Kanban boards',
              'Real-time team collaboration',
              'Role-based access control',
              'Activity logs and notifications',
            ].map((f) => (
              <div key={f} className="flex items-center gap-3 text-sm">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </div>
                <span className="text-indigo-100">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-indigo-300 text-sm">Free to use &mdash; no credit card required</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span className="text-xl font-semibold">TaskFlow</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-1">Create your account</h2>
          <p className="text-gray-500 mb-7">Get started for free — no credit card required</p>

          {apiError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  placeholder="Alex Johnson"
                  {...register('displayName')}
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors.displayName ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'}`}
                />
                {errors.displayName && <p className="mt-1 text-xs text-red-500">{errors.displayName.message}</p>}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">@</span>
                  <input
                    type="text"
                    placeholder="alexj"
                    {...register('username')}
                    onChange={(e) => {
                      e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
                      register('username').onChange(e);
                    }}
                    className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors.username ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'}`}
                  />
                </div>
                {errors.username && <p className="mt-1 text-xs text-red-500">{errors.username.message}</p>}
                {!errors.username && <p className="mt-1 text-xs text-gray-400">Lowercase letters, numbers, _ and - only</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <input
                type="email"
                placeholder="you@example.com"
                {...register('email')}
                className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors.email ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'}`}
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password', { onChange: (e) => setPassword(e.target.value) })}
                  className={`w-full px-4 py-2.5 pr-11 rounded-xl border bg-white text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors.password ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Strength bar */}
              {password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1.5">
                    {[1,2,3].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${strength >= i ? strengthColor : 'bg-gray-200'}`} />
                    ))}
                  </div>
                  <div className="flex gap-3">
                    {passwordRules.map((r) => (
                      <div key={r.label} className={`flex items-center gap-1 text-xs ${r.test(password) ? 'text-green-600' : 'text-gray-400'}`}>
                        <Check className="w-3 h-3" />
                        {r.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-medium text-sm transition-colors disabled:opacity-60 mt-1"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-indigo-600 hover:text-indigo-700 font-medium">Sign in</Link>
          </p>
          <p className="text-center text-xs text-gray-400 mt-4">
            By signing up you agree to our{' '}
            <span className="text-indigo-500 cursor-pointer">Terms</span> and{' '}
            <span className="text-indigo-500 cursor-pointer">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  );
}
