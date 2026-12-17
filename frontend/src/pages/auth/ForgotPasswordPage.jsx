import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail } from 'lucide-react';
import { forgotPasswordApi } from '../../services/authApi';
import { Button } from '../../components/ui/Button';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export function ForgotPasswordPage() {
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      const res = await forgotPasswordApi(email);
      setSubmittedMessage(
        res.message || 'If an account exists, a password reset link has been sent.'
      );
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to process request.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-soft p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-bold text-brand-black">
            Forgot Password
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Enter your account email and we will send a time-limited reset link.
          </p>
        </div>

        {submittedMessage ? (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="w-11 h-11 text-brand-success mx-auto" />
            <p className="text-sm text-brand-text">{submittedMessage}</p>
            <Link to="/login" className="inline-block">
              <Button variant="primary">Back to Sign In</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-xs text-brand-error"
              >
                {serverError}
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-brand-black mb-1.5">
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                {...register('email')}
                className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
              />
              {errors.email && (
                <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
              <Mail className="w-4 h-4" />
              Send Reset Link
            </Button>

            <p className="text-center text-xs text-brand-muted pt-2">
              Remembered your password?{' '}
              <Link to="/login" className="font-semibold text-brand-orange hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
