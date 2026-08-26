'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Mail, Lock, LayoutTemplate, ArrowRight, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { staggerContainer, staggerItem, slideUp } from '@/lib/animations'
import { apiClient } from '@/lib/api-client'
import { setAuthCookie, User } from '@/lib/auth'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  remember: z.boolean().optional(),
})
type LoginForm = z.infer<typeof loginSchema>

const features = [
  { icon: Mail, label: 'Email Templates', description: 'Design rich HTML emails' },
  { icon: Zap, label: 'WhatsApp Templates', description: 'Create compliant WA messages' },
  { icon: LayoutTemplate, label: 'SMS Templates', description: 'Manage SMS campaigns' },
]

export default function LoginPage() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { remember: false },
  })

  const rememberValue = watch('remember')

  const onSubmit = async (data: LoginForm) => {
    try {
      const result = await apiClient.post<{ access_token: string; user: User }>(
        '/api/v1/auth/login',
        { email: data.email, password: data.password }
      )
      setAuthCookie(result.access_token, result.user)
      toast.success(`Welcome back, ${result.user.username}!`)
      router.push('/dashboard')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — brand panel */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex lg:w-[52%] bg-[#0B192C] relative overflow-hidden flex-col justify-between p-12"
      >
        {/* Background concentric circles pattern */}
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full border border-white"
              style={{
                width: `${(i + 1) * 120}px`,
                height: `${(i + 1) * 120}px`,
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <Image src="/logo.png" alt="i-notif" width={180} height={56} className="h-14 w-auto max-w-[220px] object-contain" unoptimized />
        </div>

        {/* Headline + feature bullets */}
        <div className="relative z-10 flex-1 flex flex-col justify-center">
          <motion.div variants={staggerContainer} initial="initial" animate="enter">
            <motion.h2
              variants={staggerItem}
              className="text-4xl font-bold text-white tracking-tight leading-tight mb-4"
            >
              One platform for all your communication templates.
            </motion.h2>
            <motion.p
              variants={staggerItem}
              className="text-zinc-400 text-lg leading-relaxed mb-12"
            >
              Create, manage, and deploy email, WhatsApp, and SMS templates from a single, elegant workspace.
            </motion.p>
            <div className="space-y-4">
              {features.map((feature) => (
                <motion.div key={feature.label} variants={staggerItem} className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                    <feature.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">{feature.label}</p>
                    <p className="text-zinc-500 text-sm">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Copyright */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="relative z-10 text-zinc-600 text-sm"
        >
          © 2024 i-notif. All rights reserved.
        </motion.p>
      </motion.div>

      {/* Right — login form */}
      <motion.div
        variants={slideUp}
        initial="initial"
        animate="enter"
        className="flex-1 flex items-center justify-center p-8 bg-background"
      >
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
              <LayoutTemplate className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="font-semibold tracking-tight">TemplateHub</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1.5">
              Sign in to your account
            </h1>
            <p className="text-muted-foreground text-sm">Enter your credentials to continue.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-9 h-10"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="text-destructive text-xs">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9 h-10"
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="text-destructive text-xs">{errors.password.message}</p>
              )}
            </div>

            {/* Remember me + Forgot password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={rememberValue ?? false}
                  onCheckedChange={(checked) => setValue('remember', checked === true)}
                />
                <Label
                  htmlFor="remember"
                  className="text-sm text-muted-foreground font-normal cursor-pointer"
                >
                  Remember me
                </Label>
              </div>
              <button
                type="button"
                className="text-sm text-primary hover:underline font-medium"
              >
                Forgot password?
              </button>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" />
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign In <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            {/* Google */}
            <Button type="button" variant="outline" className="w-full h-10 gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Continue with Google
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Use any email + password (6+ chars) to sign in to the demo.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
