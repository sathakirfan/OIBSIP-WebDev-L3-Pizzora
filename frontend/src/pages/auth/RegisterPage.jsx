import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Must include at least one letter')
      .regex(/\d/, 'Must include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await registerAccount(values);
      showToast({
        title: 'Account Created',
        message: res.message || 'Check your email to verify your account.',
        type: 'success',
      });
      navigate('/profile', { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          err.message ||
          'Registration failed. Please try again.'
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-md mx-auto px-4 py-12 sm:py-14"
    >
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-soft p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-bold text-brand-black">Create Account</h1>
          <p className="text-sm text-brand-muted mt-1">
            Join PIZZORA for saved addresses, custom pies, and live order tracking.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-xs font-medium text-brand-error"
          >
            {serverError}
          </div>
        )}

        <GoogleAuthButton
          redirectTo="/dashboard"
          text="signup_with"
          onError={setServerError}
        />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-brand-black mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              placeholder="Sathak Sharma"
              {...register('name')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.name && (
              <p className="text-xs text-brand-error mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-brand-black mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.email && (
              <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-brand-black mb-1.5">
              Mobile Number (10 digits)
            </label>
            <input
              id="reg-phone"
              type="tel"
              placeholder="9876543210"
              {...register('phone')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.phone && (
              <p className="text-xs text-brand-error mt-1">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-brand-black mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 8 chars, letters + numbers"
                {...register('password')}
                className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-black"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-brand-error mt-1">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-brand-black mb-1.5">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter password"
              {...register('confirmPassword')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-brand-error mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            <UserPlus className="w-4 h-4" />
            Create Account
          </Button>
        </form>

        <p className="text-center text-xs text-brand-muted mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-orange hover:underline">
            Sign in
          </Link>
        </p>

        <p className="text-center text-[11px] text-brand-muted/80 mt-4 leading-relaxed">
          By creating an account, you agree to our{' '}
          <Link to="/terms-and-conditions" className="underline hover:text-brand-orange">
            Terms &amp; Conditions
          </Link>{' '}
          and{' '}
          <Link to="/privacy-policy" className="underline hover:text-brand-orange">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </motion.div>
  );
}
