import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Flame, LogIn } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const redirectTo = location.state?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await login(values);
      showToast({
        title: `Welcome back, ${res.data.user.name}`,
        message: 'You are signed in to PIZZORA.',
        type: 'success',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to sign in. Please try again.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-md mx-auto px-4 py-12 sm:py-16"
    >
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-soft p-6 sm:p-8">
        <div className="text-center mb-7">
          <span className="w-12 h-12 rounded-2xl bg-brand-orange text-white inline-flex items-center justify-center mb-3 shadow-soft">
            <Flame className="w-6 h-6" />
          </span>
          <h1 className="font-display text-3xl font-bold text-brand-black">Sign In</h1>
          <p className="text-sm text-brand-muted mt-1">
            Access your saved addresses, orders, and live kitchen tracking.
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
          redirectTo={redirectTo}
          text="continue_with"
          onError={setServerError}
        />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-brand-black mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.email && (
              <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-brand-black">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand-orange hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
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

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        </form>

        <p className="text-center text-xs text-brand-muted mt-6">
          New to PIZZORA?{' '}
          <Link to="/register" className="font-semibold text-brand-orange hover:underline">
            Create an account
          </Link>
        </p>

        <p className="text-center text-[11px] text-brand-muted/80 mt-4 leading-relaxed">
          By signing in, you agree to our{' '}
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
