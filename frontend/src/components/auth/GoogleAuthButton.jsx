import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function GoogleAuthButton({
  redirectTo = '/dashboard',
  text = 'continue_with',
  onError,
}) {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const [authenticating, setAuthenticating] = useState(false);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    return null;
  }

  const handleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential;
    if (!credential) {
      onError?.('Google sign-in did not return a valid credential. Please try again.');
      return;
    }

    setAuthenticating(true);
    onError?.('');

    try {
      const res = await loginWithGoogle(credential);
      showToast({
        title: `Welcome, ${res.data.user.name}`,
        message: 'You are signed in with Google.',
        type: 'success',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message = !err.response
        ? 'Cannot reach the PIZZORA server. Please verify the backend API is running and try again.'
        : err.response?.data?.message ||
          'Unable to sign in with Google. Please try again.';
      onError?.(message);
      showToast({
        title: 'Google Sign-In Failed',
        message,
        type: 'error',
      });
    } finally {
      setAuthenticating(false);
    }
  };

  const handleError = () => {
    const message = 'Google sign-in was cancelled or blocked. Please try again.';
    onError?.(message);
  };

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <div className="space-y-4 mb-5">
        <div className="flex flex-col items-center justify-center min-h-[44px]">
          {authenticating ? (
            <div className="w-full py-2.5 px-4 rounded-full border border-brand-black/15 bg-brand-cream/40 flex items-center justify-center gap-2 text-xs font-semibold text-brand-black">
              <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
              Signing in with Google...
            </div>
          ) : (
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={handleError}
              text={text}
              shape="pill"
              theme="outline"
              size="large"
              logo_alignment="left"
            />
          )}
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-brand-black/10" />
          <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            or continue with email
          </span>
          <div className="flex-grow border-t border-brand-black/10" />
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}
