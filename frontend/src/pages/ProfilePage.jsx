import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  changePasswordApi,
  fetchMyOrdersApi,
  resendVerificationApi,
  updateProfileApi,
} from '../services/authApi';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
});

const addressFormSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(40),
  street: z.string().trim().min(5, 'Street address is required').max(200),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN'),
});

const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Must include at least one letter')
      .regex(/\d/, 'Must include at least one number'),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [resending, setResending] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const addressForm = useForm({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: 'Home',
      street: '',
      landmark: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '',
    },
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  useEffect(() => {
    fetchMyOrdersApi()
      .then((res) => setOrders(res?.data?.orders || []))
      .catch(() => setOrders([]));
  }, []);

  const handleSaveProfile = async (values) => {
    try {
      const res = await updateProfileApi(values);
      setUser(res.data.user);
      showToast({
        title: 'Profile Updated',
        message: 'Your contact details have been saved.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to update profile.',
        type: 'error',
      });
    }
  };

  const handleAddAddress = async (values) => {
    setSavingAddress(true);
    try {
      const existing = user?.addresses || [];
      const nextAddresses = [
        ...existing,
        { ...values, landmark: values.landmark || '', isDefault: existing.length === 0 },
      ];
      const res = await updateProfileApi({ addresses: nextAddresses });
      setUser(res.data.user);
      addressForm.reset({
        label: 'Home',
        street: '',
        landmark: '',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '',
      });
      showToast({
        title: 'Address Saved',
        message: 'Delivery address added to your account.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.response?.data?.message || 'Unable to add address.',
        type: 'error',
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleRemoveAddress = async (indexToRemove) => {
    try {
      const nextAddresses = (user?.addresses || []).filter(
        (_addr, idx) => idx !== indexToRemove
      );
      const res = await updateProfileApi({ addresses: nextAddresses });
      setUser(res.data.user);
      showToast({
        title: 'Address Removed',
        message: 'Delivery address deleted.',
        type: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.response?.data?.message || 'Unable to delete address.',
        type: 'error',
      });
    }
  };

  const handleChangePassword = async (values) => {
    try {
      const res = await changePasswordApi(values);
      passwordForm.reset();
      showToast({
        title: 'Password Changed',
        message: res.message || 'Your password has been updated.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Password Update Failed',
        message: err.response?.data?.message || 'Unable to change password.',
        type: 'error',
      });
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await resendVerificationApi();
      showToast({
        title: 'Verification Sent',
        message: res.message,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.response?.data?.message || 'Could not send verification link.',
        type: 'error',
      });
    } finally {
      setResending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast({
      title: 'Signed Out',
      message: 'You have been logged out safely.',
      type: 'info',
    });
    navigate('/');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8"
    >
      {/* Top Banner */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-orange text-white flex items-center justify-center font-display font-bold text-2xl shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'P'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-black">
                Welcome, {user?.name}
              </h1>
              {user?.isVerified ? (
                <Badge tone="success">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Email
                </Badge>
              ) : (
                <Badge tone="error">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Email Unverified
                </Badge>
              )}
            </div>
            <p className="text-sm text-brand-muted mt-1">
              {user?.email} • +91 {user?.phone}
            </p>
          </div>
        </div>

        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>

      {!user?.isVerified && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-amber-950">
            <strong>Verify your email address</strong> to unlock placing paid orders and live kitchen tracking.
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={resending}
            onClick={handleResendVerification}
          >
            <Send className="w-3.5 h-3.5" />
            Resend Verification Email
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-6 space-y-6">
          {/* Edit Profile */}
          <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-brand-black/10">
              <User className="w-5 h-5 text-brand-orange" />
              <h2 className="font-display text-xl font-bold text-brand-black">
                Profile Details
              </h2>
            </div>

            <form
              onSubmit={profileForm.handleSubmit(handleSaveProfile)}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  {...profileForm.register('name')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {profileForm.formState.errors.name && (
                  <p className="text-xs text-brand-error mt-1">
                    {profileForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  {...profileForm.register('phone')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {!user?.phone && (
                  <p className="text-xs text-brand-muted mt-1">
                    Add your 10-digit mobile number for delivery updates and faster checkout.
                  </p>
                )}
                {profileForm.formState.errors.phone && (
                  <p className="text-xs text-brand-error mt-1">
                    {profileForm.formState.errors.phone.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={profileForm.formState.isSubmitting}
              >
                Save Profile Changes
              </Button>
            </form>
          </section>

          {/* Change Password */}
          <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-brand-black/10">
              <KeyRound className="w-5 h-5 text-brand-orange" />
              <h2 className="font-display text-xl font-bold text-brand-black">
                Change Password
              </h2>
            </div>

            {user?.authProvider === 'google' ? (
              <div className="rounded-2xl border border-brand-black/10 bg-brand-cream/50 p-4 text-xs text-brand-muted leading-relaxed">
                This account is connected with <strong className="text-brand-black">Google Sign-In</strong>. Password management is handled through your Google Account.
              </div>
            ) : (
            <form
              onSubmit={passwordForm.handleSubmit(handleChangePassword)}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  {...passwordForm.register('currentPassword')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {passwordForm.formState.errors.currentPassword && (
                  <p className="text-xs text-brand-error mt-1">
                    {passwordForm.formState.errors.currentPassword.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  {...passwordForm.register('newPassword')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-xs text-brand-error mt-1">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  {...passwordForm.register('confirmNewPassword')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {passwordForm.formState.errors.confirmNewPassword && (
                  <p className="text-xs text-brand-error mt-1">
                    {passwordForm.formState.errors.confirmNewPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="secondary"
                loading={passwordForm.formState.isSubmitting}
              >
                Update Password
              </Button>
            </form>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-6 space-y-6">
          {/* Saved Addresses */}
          <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-5">
            <div className="flex items-center gap-2 pb-2 border-b border-brand-black/10">
              <MapPin className="w-5 h-5 text-brand-orange" />
              <h2 className="font-display text-xl font-bold text-brand-black">
                Saved Delivery Addresses
              </h2>
            </div>

            {user?.addresses?.length ? (
              <div className="space-y-3">
                {user.addresses.map((addr, index) => (
                  <div
                    key={addr._id || index}
                    className="rounded-2xl bg-brand-cream/60 border border-brand-black/10 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="text-sm">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-orange/15 text-brand-orange">
                        {addr.label}
                      </span>
                      <p className="font-semibold text-brand-black mt-1.5">{addr.street}</p>
                      <p className="text-xs text-brand-muted">
                        {addr.city}, {addr.state} — {addr.postalCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAddress(index)}
                      aria-label="Remove address"
                      className="text-brand-error hover:bg-brand-error/10 p-2 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-brand-muted">No saved addresses yet.</p>
            )}

            <form
              onSubmit={addressForm.handleSubmit(handleAddAddress)}
              className="pt-3 border-t border-brand-black/10 space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Add New Address
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Label (Home/Work)"
                  {...addressForm.register('label')}
                  className="px-3.5 py-2 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
                />
                <input
                  type="text"
                  placeholder="Street / Flat *"
                  {...addressForm.register('street')}
                  className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="City *"
                  {...addressForm.register('city')}
                  className="px-3.5 py-2 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
                />
                <input
                  type="text"
                  placeholder="State *"
                  {...addressForm.register('state')}
                  className="px-3.5 py-2 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
                />
                <input
                  type="text"
                  placeholder="6-digit PIN *"
                  {...addressForm.register('postalCode')}
                  className="px-3.5 py-2 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
                />
              </div>
              {(addressForm.formState.errors.street ||
                addressForm.formState.errors.postalCode) && (
                <p className="text-xs text-brand-error">
                  {addressForm.formState.errors.street?.message ||
                    addressForm.formState.errors.postalCode?.message}
                </p>
              )}
              <Button type="submit" variant="outline" size="sm" loading={savingAddress}>
                <Plus className="w-4 h-4" />
                Add Address
              </Button>
            </form>
          </section>

          {/* Order History Summary */}
          <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-black/10">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-brand-orange" />
                <h2 className="font-display text-xl font-bold text-brand-black">
                  Recent Orders ({orders.length})
                </h2>
              </div>
              <Link to="/menu" className="text-xs font-semibold text-brand-orange hover:underline">
                Order Pizza →
              </Link>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-brand-muted">
                You haven&apos;t placed any orders yet. Explore the menu or build your own pizza!
              </p>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((order) => (
                  <div
                    key={order._id}
                    className="rounded-2xl border border-brand-black/10 p-4 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-semibold text-brand-black">{order.orderNumber}</p>
                      <p className="text-xs text-brand-muted">
                        {order.orderStatus} • ₹{order.totalAmount}
                      </p>
                    </div>
                    <Badge tone="orange">{order.paymentStatus}</Badge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </motion.div>
  );
}
