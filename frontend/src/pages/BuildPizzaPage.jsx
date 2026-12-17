import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  PIZZA_BASES,
  PIZZA_CHEESES,
  PIZZA_SAUCES,
  PIZZA_VEGETABLES,
} from '../data/customizationOptions';
import { fetchCustomizationOptionsApi } from '../services/shopApi';
import { PizzaVisualizer } from '../components/pizza/PizzaVisualizer';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const STEPS = [
  { id: 1, title: 'Pizza Base', subtitle: 'Pick 1 of 5 crusts' },
  { id: 2, title: 'Sauce', subtitle: 'Pick 1 of 5 sauces' },
  { id: 3, title: 'Cheese', subtitle: 'Select cheese blend' },
  { id: 4, title: 'Vegetables', subtitle: 'Add fresh toppings' },
];

const CUSTOM_PIZZA_IMAGE =
  'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80';

const normalizeOption = (doc) => ({
  id: doc._id || doc.id,
  name: doc.name,
  description: doc.description,
  price: doc.price,
  ...(doc.meta || {}),
  tag: doc.meta?.tag || doc.tag,
  crustColor: doc.meta?.crustColor || doc.crustColor,
  rimColor: doc.meta?.rimColor || doc.rimColor,
  spiceLevel: doc.meta?.spiceLevel || doc.spiceLevel,
  color: doc.meta?.color || doc.color,
  shape: doc.meta?.shape || doc.shape,
});

export function BuildPizzaPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editItemKey = searchParams.get('edit');

  const { items, addItem, updateCustomItem } = useCart();
  const { showToast } = useToast();

  const [bases, setBases] = useState(PIZZA_BASES);
  const [sauces, setSauces] = useState(PIZZA_SAUCES);
  const [cheeses, setCheeses] = useState(PIZZA_CHEESES);
  const [vegetables, setVegetables] = useState(PIZZA_VEGETABLES);

  const [step, setStep] = useState(1);
  const [selectedBase, setSelectedBase] = useState(PIZZA_BASES[0]);
  const [selectedSauce, setSelectedSauce] = useState(PIZZA_SAUCES[0]);
  const [selectedCheese, setSelectedCheese] = useState(PIZZA_CHEESES[0]);
  const [selectedVeggies, setSelectedVeggies] = useState([
    PIZZA_VEGETABLES[0],
    PIZZA_VEGETABLES[1],
  ]);
  const [quantity, setQuantity] = useState(1);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    let active = true;
    fetchCustomizationOptionsApi()
      .then((res) => {
        if (!active || !res?.data) return;
        const nextBases = (res.data.bases || []).map(normalizeOption);
        const nextSauces = (res.data.sauces || []).map(normalizeOption);
        const nextCheeses = (res.data.cheeses || []).map(normalizeOption);
        const nextVeggies = (res.data.vegetables || []).map(normalizeOption);

        if (nextBases.length) setBases(nextBases);
        if (nextSauces.length) setSauces(nextSauces);
        if (nextCheeses.length) setCheeses(nextCheeses);
        if (nextVeggies.length) setVegetables(nextVeggies);

        if (!editItemKey) {
          if (nextBases[0]) setSelectedBase(nextBases[0]);
          if (nextSauces[0]) setSelectedSauce(nextSauces[0]);
          if (nextCheeses[0]) setSelectedCheese(nextCheeses[0]);
          if (nextVeggies.length >= 2) setSelectedVeggies([nextVeggies[0], nextVeggies[1]]);
        }
      })
      .catch(() => {
        // Fallback to static options when offline
      });
    return () => {
      active = false;
    };
  }, [editItemKey]);

  useEffect(() => {
    if (!editItemKey) return;
    const existing = items.find((entry) => entry.itemKey === editItemKey);
    if (existing?.customization) {
      const { base, sauce, cheese, vegetables: savedVeggies } = existing.customization;
      if (base) setSelectedBase(bases.find((b) => b.id === base.id || b.name === base.name) || base);
      if (sauce) setSelectedSauce(sauces.find((s) => s.id === sauce.id || s.name === sauce.name) || sauce);
      if (cheese) setSelectedCheese(cheeses.find((c) => c.id === cheese.id || c.name === cheese.name) || cheese);
      if (Array.isArray(savedVeggies)) {
        setSelectedVeggies(
          savedVeggies.map(
            (v) => vegetables.find((opt) => opt.id === v.id || opt.name === v.name) || v
          )
        );
      }
      setQuantity(existing.quantity || 1);
    }
  }, [editItemKey, items, bases, sauces, cheeses, vegetables]);

  const unitPrice = useMemo(() => {
    const basePrice = selectedBase?.price || 0;
    const saucePrice = selectedSauce?.price || 0;
    const cheesePrice = selectedCheese?.price || 0;
    const vegPrice = selectedVeggies.reduce((sum, v) => sum + v.price, 0);
    return basePrice + saucePrice + cheesePrice + vegPrice;
  }, [selectedBase, selectedSauce, selectedCheese, selectedVeggies]);

  const toggleVegetable = (veg) => {
    setSelectedVeggies((prev) => {
      const exists = prev.some((item) => item.id === veg.id);
      if (exists) {
        return prev.filter((item) => item.id !== veg.id);
      }
      return [...prev, veg];
    });
  };

  const validateCurrentStep = (targetStep) => {
    setValidationError('');
    if (targetStep > 1 && !selectedBase) {
      setValidationError('Please select a pizza base before continuing.');
      return false;
    }
    if (targetStep > 2 && !selectedSauce) {
      setValidationError('Please select a sauce before continuing.');
      return false;
    }
    if (targetStep > 3 && !selectedCheese) {
      setValidationError('Please choose a cheese type before continuing.');
      return false;
    }
    return true;
  };

  const goToStep = (targetStep) => {
    if (targetStep < step || validateCurrentStep(targetStep)) {
      setStep(targetStep);
    }
  };

  const handleReset = () => {
    setSelectedBase(null);
    setSelectedSauce(null);
    setSelectedCheese(null);
    setSelectedVeggies([]);
    setQuantity(1);
    setValidationError('');
    setStep(1);
  };

  const handleSaveToCart = async () => {
    if (!selectedBase || !selectedSauce || !selectedCheese) {
      setValidationError('Base, Sauce, and Cheese selections are all required.');
      showToast({
        title: 'Incomplete Pizza',
        message: 'Please select a base, sauce, and cheese before adding to cart.',
        type: 'error',
      });
      return;
    }

    const customization = {
      base: { id: selectedBase.id, name: selectedBase.name, price: selectedBase.price },
      sauce: { id: selectedSauce.id, name: selectedSauce.name, price: selectedSauce.price },
      cheese: { id: selectedCheese.id, name: selectedCheese.name, price: selectedCheese.price },
      vegetables: selectedVeggies.map((v) => ({
        id: v.id,
        name: v.name,
        price: v.price,
      })),
    };

    const customProduct = {
      _id: 'custom-pizza',
      name: `Custom ${selectedBase.name.split(' ')[0]} Pizza`,
      price: unitPrice,
      image: CUSTOM_PIZZA_IMAGE,
      category: 'Custom Creation',
      isVegetarian: true,
    };

    if (editItemKey) {
      await updateCustomItem(editItemKey, customProduct, customization, quantity);
      showToast({
        title: 'Customization Updated',
        message: 'Your custom pizza in the cart has been updated.',
        type: 'success',
      });
      navigate('/cart');
      return;
    }

    await addItem(customProduct, quantity, customization);
    showToast({
      title: 'Custom Pizza Added',
      message: `${quantity} × ${customProduct.name} added to your cart.`,
      type: 'success',
    });
    navigate('/cart');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <Badge tone="orange" className="mb-2">
            <ChefHat className="w-3.5 h-3.5" />
            {editItemKey ? 'Editing Custom Pizza' : 'Interactive 4-Step Studio'}
          </Badge>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-black">
            Build Your Own Pizza
          </h1>
          <p className="text-sm sm:text-base text-brand-muted mt-1.5">
            Select your crust, house sauce, cheese blend, and fresh vegetables. Prices update live and are verified on checkout.
          </p>
        </div>

        <Button variant="ghost" size="sm" onClick={handleReset} className="self-start sm:self-auto">
          <RotateCcw className="w-4 h-4" />
          Clear Selections
        </Button>
      </div>

      {/* Step Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isCompleted =
            (item.id === 1 && Boolean(selectedBase)) ||
            (item.id === 2 && Boolean(selectedSauce)) ||
            (item.id === 3 && Boolean(selectedCheese)) ||
            (item.id === 4 && selectedVeggies.length > 0);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goToStep(item.id)}
              className={`text-left rounded-2xl p-4 border transition-all ${
                isCurrent
                  ? 'bg-brand-black text-white border-brand-black shadow-soft'
                  : 'bg-brand-surface text-brand-text border-brand-black/10 hover:border-brand-orange'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isCurrent ? 'text-brand-orange' : 'text-brand-muted'
                  }`}
                >
                  Step 0{item.id}
                </span>
                {isCompleted && (
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      isCurrent
                        ? 'bg-brand-orange text-white'
                        : 'bg-brand-success/15 text-brand-success'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>
              <p className="font-display font-bold text-base">{item.title}</p>
              <p className={`text-xs ${isCurrent ? 'text-white/70' : 'text-brand-muted'}`}>
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-sm font-medium text-brand-error"
        >
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: STEP OPTIONS */}
        <div className="lg:col-span-7 space-y-6">
          {/* STEP 1: BASE */}
          {step === 1 && (
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
              <h2 className="font-display text-2xl font-bold text-brand-black mb-1">
                Step 1: Choose Pizza Base
              </h2>
              <p className="text-sm text-brand-muted mb-5">
                Select one of our five freshly proofed artisanal crusts.
              </p>

              <div className="grid grid-cols-1 gap-3.5">
                {bases.map((base) => {
                  const selected = selectedBase?.id === base.id;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => {
                        setSelectedBase(base);
                        setValidationError('');
                      }}
                      className={`text-left rounded-2xl p-4 border-2 transition-all flex items-start justify-between gap-4 ${
                        selected
                          ? 'border-brand-orange bg-brand-orange/5'
                          : 'border-brand-black/10 hover:border-brand-black/30'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className="w-10 h-10 rounded-full shrink-0 border-4 mt-0.5"
                          style={{
                            backgroundColor: base.crustColor,
                            borderColor: base.rimColor,
                          }}
                        />
                        <div>
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="font-display font-bold text-brand-black">
                              {base.name}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-cream text-brand-orange">
                              {base.tag}
                            </span>
                          </div>
                          <p className="text-xs text-brand-muted mt-1">{base.description}</p>
                        </div>
                      </div>
                      <span className="font-bold text-sm text-brand-black shrink-0">
                        ₹{base.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 2: SAUCE */}
          {step === 2 && (
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
              <h2 className="font-display text-2xl font-bold text-brand-black mb-1">
                Step 2: Choose Sauce
              </h2>
              <p className="text-sm text-brand-muted mb-5">
                Five signature house-simmered sauces crafted fresh daily.
              </p>

              <div className="grid grid-cols-1 gap-3.5">
                {sauces.map((sauce) => {
                  const selected = selectedSauce?.id === sauce.id;
                  return (
                    <button
                      key={sauce.id}
                      type="button"
                      onClick={() => {
                        setSelectedSauce(sauce);
                        setValidationError('');
                      }}
                      className={`text-left rounded-2xl p-4 border-2 transition-all flex items-start justify-between gap-4 ${
                        selected
                          ? 'border-brand-orange bg-brand-orange/5'
                          : 'border-brand-black/10 hover:border-brand-black/30'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className="w-10 h-10 rounded-full shrink-0 border border-brand-black/15 mt-0.5"
                          style={{ backgroundColor: sauce.color }}
                        />
                        <div>
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="font-display font-bold text-brand-black">
                              {sauce.name}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-cream text-brand-muted">
                              {sauce.spiceLevel}
                            </span>
                          </div>
                          <p className="text-xs text-brand-muted mt-1">{sauce.description}</p>
                        </div>
                      </div>
                      <span className="font-bold text-sm text-brand-black shrink-0">
                        +₹{sauce.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 3: CHEESE */}
          {step === 3 && (
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
              <h2 className="font-display text-2xl font-bold text-brand-black mb-1">
                Step 3: Choose Cheese
              </h2>
              <p className="text-sm text-brand-muted mb-5">
                Pick the cheese melt profile for your pizza.
              </p>

              <div className="grid grid-cols-1 gap-3.5">
                {cheeses.map((cheese) => {
                  const selected = selectedCheese?.id === cheese.id;
                  return (
                    <button
                      key={cheese.id}
                      type="button"
                      onClick={() => {
                        setSelectedCheese(cheese);
                        setValidationError('');
                      }}
                      className={`text-left rounded-2xl p-4 border-2 transition-all flex items-start justify-between gap-4 ${
                        selected
                          ? 'border-brand-orange bg-brand-orange/5'
                          : 'border-brand-black/10 hover:border-brand-black/30'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className="w-10 h-10 rounded-full shrink-0 border border-brand-black/15 mt-0.5"
                          style={{ backgroundColor: cheese.color }}
                        />
                        <div>
                          <span className="font-display font-bold text-brand-black block">
                            {cheese.name}
                          </span>
                          <p className="text-xs text-brand-muted mt-1">{cheese.description}</p>
                        </div>
                      </div>
                      <span className="font-bold text-sm text-brand-black shrink-0">
                        +₹{cheese.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 4: VEGETABLES */}
          {step === 4 && (
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-brand-black mb-1">
                    Step 4: Choose Vegetables
                  </h2>
                  <p className="text-sm text-brand-muted">
                    Select as many fresh vegetables and toppings as you want ({selectedVeggies.length} selected).
                  </p>
                </div>
                {selectedVeggies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedVeggies([])}
                    className="text-xs font-semibold text-brand-orange hover:underline"
                  >
                    Clear Toppings
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vegetables.map((veg) => {
                  const isSelected = selectedVeggies.some((item) => item.id === veg.id);
                  return (
                    <button
                      key={veg.id}
                      type="button"
                      onClick={() => toggleVegetable(veg)}
                      aria-pressed={isSelected}
                      className={`text-left rounded-2xl p-3.5 border-2 transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-brand-orange bg-brand-orange/5'
                          : 'border-brand-black/10 hover:border-brand-black/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-brand-black/20"
                          style={{ backgroundColor: veg.color }}
                        />
                        <span className="text-sm font-semibold text-brand-black truncate">
                          {veg.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-brand-text">+₹{veg.price}</span>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            isSelected
                              ? 'bg-brand-orange border-brand-orange text-white'
                              : 'border-brand-black/20'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Step Footer Navigation */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
            >
              <ArrowLeft className="w-4 h-4" />
              Previous Step
            </Button>

            {step < 4 ? (
              <Button variant="secondary" onClick={() => goToStep(step + 1)}>
                Next: {STEPS[step].title}
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button variant="primary" onClick={handleSaveToCart}>
                <ShoppingBag className="w-4 h-4" />
                {editItemKey ? 'Save Customization' : 'Add Custom Pizza to Cart'}
              </Button>
            )}
          </div>
        </div>

        {/* RIGHT: LIVE PIZZA PREVIEW & ORDER SUMMARY */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-soft space-y-5">
          <div className="flex items-center justify-between border-b border-brand-black/10 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Live Pizza Preview
              </span>
              <h2 className="font-display text-xl font-bold text-brand-black">
                Your Custom Creation
              </h2>
            </div>
            <span className="font-display text-2xl font-bold text-brand-black">
              ₹{unitPrice * quantity}
            </span>
          </div>

          <div className="rounded-2xl bg-brand-cream/70 border border-brand-black/10 p-3">
            <PizzaVisualizer
              base={selectedBase}
              sauce={selectedSauce}
              cheese={selectedCheese}
              vegetables={selectedVeggies}
            />
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2 py-1.5 border-b border-brand-black/5">
              <span className="text-brand-muted">Base</span>
              <span className="font-semibold text-brand-black text-right">
                {selectedBase ? `${selectedBase.name} (₹${selectedBase.price})` : 'Not selected'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1.5 border-b border-brand-black/5">
              <span className="text-brand-muted">Sauce</span>
              <span className="font-semibold text-brand-black text-right">
                {selectedSauce ? `${selectedSauce.name} (+₹${selectedSauce.price})` : 'Not selected'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1.5 border-b border-brand-black/5">
              <span className="text-brand-muted">Cheese</span>
              <span className="font-semibold text-brand-black text-right">
                {selectedCheese ? `${selectedCheese.name} (+₹${selectedCheese.price})` : 'Not selected'}
              </span>
            </div>
            <div className="py-1.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-brand-muted">Vegetables ({selectedVeggies.length})</span>
                <span className="font-semibold text-brand-black">
                  +₹{selectedVeggies.reduce((s, v) => s + v.price, 0)}
                </span>
              </div>
              {selectedVeggies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectedVeggies.map((veg) => (
                    <span
                      key={veg.id}
                      className="text-xs px-2.5 py-1 rounded-full bg-brand-cream border border-brand-black/10 text-brand-text font-medium"
                    >
                      {veg.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-brand-muted">No vegetables selected (optional)</p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-brand-black/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-brand-muted">Qty</span>
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-lg border border-brand-black/15 flex items-center justify-center hover:border-brand-orange"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 rounded-lg border border-brand-black/15 flex items-center justify-center hover:border-brand-orange"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <Button variant="primary" onClick={handleSaveToCart} className="flex-1">
              <ShoppingBag className="w-4 h-4" />
              {editItemKey ? 'Update Cart' : `Add • ₹${unitPrice * quantity}`}
            </Button>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
