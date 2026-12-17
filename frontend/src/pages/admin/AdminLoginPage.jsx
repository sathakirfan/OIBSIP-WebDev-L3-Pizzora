import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Flame, Lock, ShieldCheck } from 'lucide-react';
import { adminLoginApi } from '../../services/adminApi';
import { setStoredAuthToken } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';

const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid admin email is required'),
  password: z.string().min(1, 'Password is required'),
});

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await adminLoginApi(values);
      if (res?.data?.token) {
        setStoredAuthToken(res.data.token);
      }
      setUser(res.data.user);
      showToast({
        title: 'Admin Authenticated',
        message: 'Welcome to PIZZORA Kitchen Control.',
        type: 'success',
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Admin authentication failed.');
    }
  };

  return (
    <div className="min-h-screen bg-brand-black flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-brand-surface rounded-3xl border border-white/10 shadow-2xl p-7 sm:p-9">
        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-brand-orange text-white flex items-center justify-center mx-auto mb-3 shadow-soft">
            <Flame className="w-6 h-6" />
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-orange">
            <ShieldCheck className="w-3.5 h-3.5" />
            Restricted Kitchen Portal
          </span>
          <h1 className="font-display text-3xl font-bold text-brand-black mt-1">
            Admin Sign In
          </h1>
          <p className="text-xs text-brand-muted mt-1">
            Authorized kitchen administrators only. Customer accounts cannot access this portal.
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

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-brand-black mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              placeholder="admin@pizzora.local"
              {...register('email')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.email && (
              <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-brand-black mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.password && (
              <p className="text-xs text-brand-error mt-1">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            <Lock className="w-4 h-4" />
            Sign In to Admin Dashboard
          </Button>
        </form>

        <p className="text-center text-xs text-brand-muted mt-6">
          Looking for pizza ordering?{' '}
          <Link to="/" className="font-semibold text-brand-orange hover:underline">
            Return to PIZZORA Storefront
          </Link>
        </p>
      </div>
    </div>
  );
}
