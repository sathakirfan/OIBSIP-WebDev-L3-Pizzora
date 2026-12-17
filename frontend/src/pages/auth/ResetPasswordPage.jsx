import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound } from 'lucide-react';
import { resetPasswordApi } from '../../services/authApi';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';

const resetSchema = z
  .object({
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

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await resetPasswordApi({ token, ...values });
      showToast({
        title: 'Password Updated',
        message: res.message || 'You can now sign in with your new password.',
        type: 'success',
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Reset link is invalid or expired.');
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-8 shadow-soft space-y-4">
          <h1 className="font-display text-2xl font-bold text-brand-black">Invalid Reset Link</h1>
          <p className="text-sm text-brand-muted">The password reset token is missing.</p>
          <Link to="/forgot-password">
            <Button variant="primary">Request New Link</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-soft p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-bold text-brand-black">Set New Password</h1>
          <p className="text-sm text-brand-muted mt-1">
            Choose a strong password for your PIZZORA account.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-xs text-brand-error"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="block text-xs font-semibold text-brand-black mb-1.5">
              New Password
            </label>
            <input
              id="reset-password"
              type="password"
              placeholder="Min 8 chars, letters + numbers"
              {...register('password')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.password && (
              <p className="text-xs text-brand-error mt-1">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-xs font-semibold text-brand-black mb-1.5">
              Confirm New Password
            </label>
            <input
              id="reset-confirm"
              type="password"
              placeholder="Re-enter new password"
              {...register('confirmPassword')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-brand-error mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            <KeyRound className="w-4 h-4" />
            Reset Password
          </Button>
        </form>
      </div>
    </div>
  );
}
