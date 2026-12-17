import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useToast } from '../context/ToastContext';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(3, 'Please provide a brief subject'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export function ContactPage() {
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = (data) => {
    showToast({
      title: 'Message Received',
      message: `Thanks ${data.name}, our kitchen concierge will reply to ${data.email}.`,
      type: 'success',
    });
    reset();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
          Get In Touch
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-brand-black">
          Contact PIZZORA Kitchen
        </h1>
        <p className="text-sm sm:text-base text-brand-muted mt-2">
          Questions about allergens, bulk party catering, or an active order? Reach out to our team directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          {[
            {
              icon: MapPin,
              title: 'Flagship Kitchen',
              value: '42 Artisan Oven Lane, Indiranagar, Bengaluru 560038',
            },
            {
              icon: Phone,
              title: 'Order Desk',
              value: '+91 98765 43210',
            },
            {
              icon: Mail,
              title: 'Email Support',
              value: 'hello@pizzora.in',
            },
            {
              icon: Clock,
              title: 'Service Hours',
              value: 'Mon–Thu 11 AM – 11 PM • Fri–Sun 11 AM – 1 AM',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-brand-surface rounded-2xl border border-brand-black/10 p-5 flex items-start gap-4 shadow-card"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-orange/15 text-brand-orange flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    {item.title}
                  </p>
                  <p className="text-sm font-semibold text-brand-black mt-0.5">{item.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="lg:col-span-7 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 sm:p-8 shadow-soft space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-brand-black mb-1.5">
                Full Name
              </label>
              <input
                id="contact-name"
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
              <label htmlFor="contact-email" className="block text-xs font-semibold text-brand-black mb-1.5">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                placeholder="you@example.com"
                {...register('email')}
                className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
              />
              {errors.email && (
                <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-xs font-semibold text-brand-black mb-1.5">
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              placeholder="Party catering inquiry"
              {...register('subject')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
            />
            {errors.subject && (
              <p className="text-xs text-brand-error mt-1">{errors.subject.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-brand-black mb-1.5">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              placeholder="Tell us how we can help..."
              {...register('message')}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors resize-none"
            />
            {errors.message && (
              <p className="text-xs text-brand-error mt-1">{errors.message.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting}>
            <Send className="w-4 h-4" />
            Send Message
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
