import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  Award,
  Check,
  ChefHat,
  Clock,
  Copy,
  Flame,
  Layers,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { PIZZAS_CATALOGUE, SPECIAL_OFFERS, TESTIMONIALS } from '../data/pizzas';
import { fetchProductsApi } from '../services/shopApi';
import { PizzaCard } from '../components/pizza/PizzaCard';
import { PizzaDetailModal } from '../components/pizza/PizzaDetailModal';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { useToast } from '../context/ToastContext';
import { scrollToSection, scrollToTop } from '../utils/scroll';

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

const WHY_CHOOSE_ITEMS = [
  {
    icon: Flame,
    title: '48-Hour Sourdough Crust',
    description:
      'Cold-fermented artisan dough baked at 450°C for a blistered, light, and crisp crust.',
  },
  {
    icon: Award,
    title: 'Single-Origin Ingredients',
    description:
      'Crushed Italian San Marzano tomatoes, fior di latte mozzarella, and farm-fresh vegetables.',
  },
  {
    icon: Clock,
    title: 'Live Kitchen Tracking',
    description:
      'Watch your pizza move from Order Received to In Kitchen to Sent to Delivery in real time.',
  },
  {
    icon: ShieldCheck,
    title: 'Fresh Stock & Quality Seal',
    description:
      'Smart inventory ensures every base, sauce, cheese, and topping is fresh before you order.',
  },
];

export function HomePage() {
  const [selectedPizza, setSelectedPizza] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [pizzas, setPizzas] = useState(PIZZAS_CATALOGUE);
  const { showToast } = useToast();

  useEffect(() => {
    fetchProductsApi({ limit: 24 })
      .then((res) => {
        if (res?.data?.products?.length) {
          setPizzas(res.data.products);
        }
      })
      .catch(() => {
        // Keep static catalogue fallback if API is unreachable
      });
  }, []);

  const popularPizzas = pizzas.filter((p) => p.isPopular && p.isAvailable).slice(0, 4);
  const bestSellers = pizzas.filter((p) => p.isBestSeller && p.isAvailable).slice(0, 4);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: '' },
  });

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard?.writeText(code);
    } catch {
      // Clipboard API may be restricted; still inform user
    }
    setCopiedCode(code);
    showToast({
      title: `Coupon ${code} copied`,
      message: 'Apply this code at checkout for instant savings.',
      type: 'success',
    });
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const onSubscribe = (data) => {
    showToast({
      title: 'Welcome to PIZZORA Club',
      message: `Secret menu drops & weekend offers will be sent to ${data.email}.`,
      type: 'success',
    });
    reset();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* HERO SECTION */}
      <section id="home-top" className="relative overflow-hidden bg-artisan-grid pt-10 pb-16 sm:pt-14 sm:pb-24 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <Badge tone="orange" className="px-3.5 py-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Artisan Wood-Fired Delivery • Live Kitchen Tracking
            </Badge>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-brand-black leading-[1.08] tracking-tight">
              Crafted Over Fire.{' '}
              <span className="text-brand-orange">Delivered Blistered &amp; Hot.</span>
            </h1>

            <p className="text-base sm:text-lg text-brand-muted max-w-xl leading-relaxed">
              Explore chef-signature Neapolitan pies or craft your own masterpiece with five sourdough bases, five house-simmered sauces, artisanal cheeses, and crisp garden toppings.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/menu">
                <Button size="lg" variant="primary">
                  Explore Full Menu
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/build-pizza">
                <Button size="lg" variant="outline" className="bg-brand-surface">
                  <Layers className="w-4 h-4" />
                  Build Your Pizza
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-brand-black/10 max-w-md">
              <div>
                <p className="font-display text-2xl font-bold text-brand-black">450°C</p>
                <p className="text-xs text-brand-muted">Stone Deck Oven</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-brand-black">28 min</p>
                <p className="text-xs text-brand-muted">Avg. Hot Delivery</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-brand-black">4.9 ★</p>
                <p className="text-xs text-brand-muted">1,800+ Reviews</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-semibold text-brand-muted mr-1">Jump to:</span>
              <button
                type="button"
                onClick={() => scrollToTop('smooth')}
                className="px-3 py-1.5 rounded-full bg-brand-surface border border-brand-black/10 font-semibold text-brand-text hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('home-menu')}
                className="px-3 py-1.5 rounded-full bg-brand-surface border border-brand-black/10 font-semibold text-brand-text hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Menu
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('home-about')}
                className="px-3 py-1.5 rounded-full bg-brand-surface border border-brand-black/10 font-semibold text-brand-text hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('home-contact')}
                className="px-3 py-1.5 rounded-full bg-brand-surface border border-brand-black/10 font-semibold text-brand-text hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Contact
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border border-brand-black/10 aspect-[4/3] bg-brand-black">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=85"
                alt="Freshly baked wood-fired artisan pizza at PIZZORA"
                loading="eager"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                <div className="bg-brand-surface/95 backdrop-blur rounded-2xl px-4 py-3 shadow-lg border border-brand-black/10">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
                    Chef&apos;s Favorite Today
                  </p>
                  <p className="font-display font-bold text-brand-black text-base">
                    Black Truffle &amp; Wild Mushroom — ₹599
                  </p>
                </div>
                <div className="bg-brand-black/90 text-white rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs font-semibold">
                  <Truck className="w-4 h-4 text-brand-orange" />
                  <span>Live Oven-to-Door Tracking</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* POPULAR PIZZA COLLECTION */}
      <section id="home-menu" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
              Curated Selection
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-black">
              Popular Pizza Collection
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange hover:text-brand-orange-dark"
          >
            View all {pizzas.length} pizzas
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularPizzas.map((pizza, idx) => (
            <PizzaCard
              key={pizza._id}
              pizza={pizza}
              index={idx}
              onInspect={setSelectedPizza}
            />
          ))}
        </div>
      </section>

      {/* CUSTOM PIZZA PROMOTIONAL SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="rounded-[2rem] bg-brand-black text-brand-cream overflow-hidden border border-white/10 shadow-2xl grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-6">
            <Badge tone="orange" className="w-fit bg-brand-orange text-white border-none">
              <ChefHat className="w-3.5 h-3.5" />
              4-Step Interactive Studio
            </Badge>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              Your Dough. Your Sauce.{' '}
              <span className="text-brand-orange">Built Your Exact Way.</span>
            </h2>

            <p className="text-sm sm:text-base text-brand-cream/75 leading-relaxed max-w-xl">
              Step into the PIZZORA Customization Builder. Pick from five freshly proofed pizza bases, five signature sauces, artisanal cheeses, and unlimited fresh-cut vegetables with live pricing.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {[
                { step: '01', label: '5 Bases' },
                { step: '02', label: '5 Sauces' },
                { step: '03', label: 'Artisan Cheese' },
                { step: '04', label: 'Fresh Veggies' },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white/5 border border-white/10 p-3.5"
                >
                  <span className="text-xs font-bold text-brand-orange block">
                    STEP {item.step}
                  </span>
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link to="/build-pizza">
                <Button size="lg" variant="primary">
                  Start Customizing
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[280px]">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80"
              alt="Artisan custom pizza ingredients"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-black via-brand-black/20 to-transparent lg:block hidden" />
          </div>
        </motion.div>
      </section>

      {/* BEST-SELLING PIZZAS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
              Most Ordered This Week
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-black">
              Best-Selling Pizzas
            </h2>
          </div>
          <Link
            to="/menu?bestSeller=true"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange hover:text-brand-orange-dark"
          >
            See all best sellers
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((pizza, idx) => (
            <PizzaCard
              key={pizza._id}
              pizza={pizza}
              index={idx}
              onInspect={setSelectedPizza}
            />
          ))}
        </div>
      </section>

      {/* WHY CHOOSE PIZZORA */}
      <section id="home-about" className="bg-brand-surface border-y border-brand-black/10 py-16 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-2">
              The PIZZORA Standard
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-black">
              Why Pizza Lovers Choose PIZZORA
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.06 }}
                  className="rounded-3xl bg-brand-cream/60 border border-brand-black/10 p-6 hover:border-brand-orange/50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-2xl bg-brand-orange text-white flex items-center justify-center mb-4 shadow-soft">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-brand-black mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-brand-muted leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SPECIAL OFFERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
            Kitchen Deals
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-black">
            Special Offers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SPECIAL_OFFERS.map((offer) => (
            <div
              key={offer.id}
              className={`rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6 shadow-soft ${offer.accent}`}
            >
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/15 mb-4">
                  {offer.badge}
                </span>
                <h3 className="font-display text-2xl font-bold mb-2">{offer.title}</h3>
                <p className="text-sm opacity-90 max-w-md">{offer.description}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/20">
                <div>
                  <span className="text-xs opacity-75 block">Promo Code</span>
                  <span className="font-mono text-lg font-bold tracking-wider">
                    {offer.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(offer.code)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-black text-xs font-bold hover:bg-brand-cream transition-colors"
                >
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="w-4 h-4 text-brand-success" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CUSTOMER TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
            Verified Diners
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-black">
            What Customers Say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <div
              key={item.id}
              className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-4 h-4 text-brand-orange fill-brand-orange"
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-brand-orange/40" />
                </div>
                <p className="text-sm text-brand-text leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-brand-black/10">
                <p className="font-semibold text-sm text-brand-black">{item.name}</p>
                <p className="text-xs text-brand-muted">
                  {item.role} • Ordered {item.ordered}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER SUBSCRIPTION */}
      <section id="home-contact" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6 scroll-mt-20">
        <div className="rounded-[2rem] bg-brand-surface border border-brand-black/10 shadow-soft p-8 sm:p-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-2">
            PIZZORA Insider Table
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-black mb-3">
            Get Fresh Drops &amp; Weekend Oven Perks
          </h2>
          <p className="text-sm text-brand-muted max-w-lg mx-auto mb-7">
            Join for seasonal menu previews, chef tasting invites, and exclusive subscriber discount codes.
          </p>

          <form
            onSubmit={handleSubmit(onSubscribe)}
            noValidate
            className="max-w-md mx-auto flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 text-left">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="you@example.com"
                {...register('email')}
                className="w-full px-4 py-3 rounded-xl border border-brand-black/15 bg-brand-cream/50 text-sm text-brand-black placeholder:text-brand-muted focus:border-brand-orange focus:bg-white transition-colors"
              />
              {errors.email && (
                <p className="text-xs text-brand-error mt-1.5">{errors.email.message}</p>
              )}
            </div>
            <Button type="submit" variant="primary" loading={isSubmitting} className="shrink-0">
              Subscribe
            </Button>
          </form>
        </div>
      </section>

      <PizzaDetailModal
        pizza={selectedPizza}
        isOpen={Boolean(selectedPizza)}
        onClose={() => setSelectedPizza(null)}
      />
    </motion.div>
  );
}
