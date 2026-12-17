import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Leaf, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { PIZZA_CATEGORIES, PIZZAS_CATALOGUE } from '../data/pizzas';
import { fetchProductsApi } from '../services/shopApi';
import { PizzaCard } from '../components/pizza/PizzaCard';
import { PizzaDetailModal } from '../components/pizza/PizzaDetailModal';
import { PizzaCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';

const PAGE_SIZE = 6;

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sortBy, setSortBy] = useState('featured');
  const [onlyBestSeller, setOnlyBestSeller] = useState(
    searchParams.get('bestSeller') === 'true'
  );
  const [onlyVegetarian, setOnlyVegetarian] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [pizzas, setPizzas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPizza, setSelectedPizza] = useState(null);

  useEffect(() => {
    let active = true;
    fetchProductsApi({ limit: 50 })
      .then((res) => {
        if (!active) return;
        setPizzas(res?.data?.products || PIZZAS_CATALOGUE);
      })
      .catch(() => {
        if (!active) return;
        setPizzas(PIZZAS_CATALOGUE);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredPizzas = useMemo(() => {
    const query = search.trim().toLowerCase();

    const matches = pizzas.filter((pizza) => {
      if (category !== 'All' && pizza.category !== category) return false;
      if (onlyBestSeller && !pizza.isBestSeller) return false;
      if (onlyVegetarian && !pizza.isVegetarian) return false;
      if (query) {
        const haystack = `${pizza.name} ${pizza.description} ${pizza.category} ${
          pizza.tags?.join(' ') || ''
        }`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...matches].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...matches].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating-desc') {
      return [...matches].sort((a, b) => b.rating - a.rating);
    }
    return matches;
  }, [pizzas, search, category, sortBy, onlyBestSeller, onlyVegetarian]);

  const visiblePizzas = filteredPizzas.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPizzas.length;

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setSortBy('featured');
    setOnlyBestSeller(false);
    setOnlyVegetarian(false);
    setVisibleCount(PAGE_SIZE);
    setSearchParams({});
  };

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
    >
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
          Wood-Fired Catalogue
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-black">
          Our Artisan Pizza Menu
        </h1>
        <p className="text-sm sm:text-base text-brand-muted mt-2 max-w-2xl">
          Hand-stretched 48-hour fermented dough across six curated styles. Filter by dietary preference, category, or price.
        </p>
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-card p-5 mb-8 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <label htmlFor="pizza-search" className="sr-only">
              Search pizzas
            </label>
            <input
              id="pizza-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search pizzas, toppings, or styles..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm text-brand-black placeholder:text-brand-muted focus:border-brand-orange focus:bg-white transition-colors"
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOnlyVegetarian((prev) => !prev);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-pressed={onlyVegetarian}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                onlyVegetarian
                  ? 'bg-brand-success text-white border-brand-success'
                  : 'bg-brand-cream/50 text-brand-text border-brand-black/15 hover:border-brand-success'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              Vegetarian Only
            </button>

            <button
              type="button"
              onClick={() => {
                setOnlyBestSeller((prev) => !prev);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-pressed={onlyBestSeller}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                onlyBestSeller
                  ? 'bg-brand-orange text-white border-brand-orange'
                  : 'bg-brand-cream/50 text-brand-text border-brand-black/15 hover:border-brand-orange'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Best Sellers
            </button>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-brand-muted shrink-0" />
            <label htmlFor="sort-pizzas" className="sr-only">
              Sort pizzas
            </label>
            <select
              id="sort-pizzas"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm text-brand-black font-medium focus:border-brand-orange focus:bg-white transition-colors"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Rating: Highest First</option>
            </select>
          </div>
        </div>

        {/* CATEGORY TABS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {PIZZA_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors border ${
                  active
                    ? 'bg-brand-black text-white border-brand-black'
                    : 'bg-brand-cream/60 text-brand-text border-brand-black/10 hover:border-brand-orange hover:text-brand-orange'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESULTS SUMMARY BAR */}
      <div className="flex items-center justify-between mb-6 text-sm text-brand-muted">
        <p>
          Showing <strong className="text-brand-black">{visiblePizzas.length}</strong> of{' '}
          <strong className="text-brand-black">{filteredPizzas.length}</strong> pizzas
        </p>
        {(search || category !== 'All' || onlyBestSeller || onlyVegetarian || sortBy !== 'featured') && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* PRODUCT GRID / SKELETON / EMPTY STATE */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <PizzaCardSkeleton key={idx} />
          ))}
        </div>
      ) : visiblePizzas.length === 0 ? (
        <EmptyState
          title="No pizzas match your filters"
          description="Try clearing a filter or searching for another crust, cheese, or topping."
          actionLabel="Show All Pizzas"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visiblePizzas.map((pizza, idx) => (
              <PizzaCard
                key={pizza._id}
                pizza={pizza}
                index={idx}
                onInspect={setSelectedPizza}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-10 text-center">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="bg-brand-surface"
              >
                Load More Pizzas ({filteredPizzas.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </>
      )}

      <PizzaDetailModal
        pizza={selectedPizza}
        isOpen={Boolean(selectedPizza)}
        onClose={() => setSelectedPizza(null)}
      />
    </motion.div>
  );
}
