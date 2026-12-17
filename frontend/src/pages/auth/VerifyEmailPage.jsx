import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { verifyEmailApi } from '../../services/authApi';
import { setStoredAuthToken } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { setUser } = useAuth();

  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    verifyEmailApi(token)
      .then((res) => {
        if (!active) return;
        if (res?.data?.token) {
          setStoredAuthToken(res.data.token);
        }
        if (res?.data?.user) {
          setUser(res.data.user);
        }
        setStatus('success');
        setMessage(res.message || 'Your email has been verified!');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err.response?.data?.message || 'Verification link is invalid or expired.'
        );
      });

    return () => {
      active = false;
    };
  }, [token, setUser]);

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-8 text-center shadow-soft space-y-4">
        {status === 'verifying' && (
          <Loader2 className="w-10 h-10 text-brand-orange animate-spin mx-auto" />
        )}
        {status === 'success' && (
          <CheckCircle2 className="w-12 h-12 text-brand-success mx-auto" />
        )}
        {status === 'error' && (
          <AlertTriangle className="w-12 h-12 text-brand-error mx-auto" />
        )}

        <h1 className="font-display text-2xl font-bold text-brand-black">
          {status === 'verifying'
            ? 'Verifying Email'
            : status === 'success'
            ? 'Email Verified'
            : 'Verification Failed'}
        </h1>
        <p className="text-sm text-brand-muted">{message}</p>

        <div className="pt-2 flex justify-center gap-3">
          <Link to="/profile">
            <Button variant="primary">Go to Profile</Button>
          </Link>
          <Link to="/menu">
            <Button variant="outline">Browse Menu</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
