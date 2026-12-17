export const PIZZA_BASES = [
  {
    id: 'base-classic-sourdough',
    name: 'Classic Hand-Tossed Sourdough',
    description: '48-hour cold-fermented dough with an airy, blistered cornicione.',
    price: 179,
    tag: 'Signature',
    crustColor: '#E5B278',
    rimColor: '#C98A4B',
  },
  {
    id: 'base-thin-roman',
    name: 'Thin & Crispy Roman Crust',
    description: 'Ultra-light, crisp stone-baked base crafted for bold toppings.',
    price: 169,
    tag: 'Light & Crisp',
    crustColor: '#ECC188',
    rimColor: '#D19B59',
  },
  {
    id: 'base-whole-wheat',
    name: 'Whole Wheat Multigrain',
    description: 'Stone-milled whole grain flour toasted with flax & sesame.',
    price: 199,
    tag: 'Wholesome',
    crustColor: '#C7925B',
    rimColor: '#9E6B3B',
  },
  {
    id: 'base-gluten-free',
    name: 'Gluten-Free Artisan Crust',
    description: 'Rice & chickpea flour blend baked to a golden crisp finish.',
    price: 229,
    tag: 'Gluten-Free',
    crustColor: '#E8C58E',
    rimColor: '#C59A5B',
  },
  {
    id: 'base-cheese-burst',
    name: 'Cheese-Burst Stuffed Crust',
    description: 'Molten cheddar-mozzarella pocket sealed inside a thick golden rim.',
    price: 259,
    tag: 'Indulgent',
    crustColor: '#E0A458',
    rimColor: '#BA782C',
  },
];

export const PIZZA_SAUCES = [
  {
    id: 'sauce-marinara',
    name: 'San Marzano Marinara',
    description: 'Slow-crushed Italian plum tomatoes, sea salt, garlic, and sweet basil.',
    price: 49,
    spiceLevel: 'Mild',
    color: '#C83A2B',
  },
  {
    id: 'sauce-arrabbiata',
    name: 'Spicy Arrabbiata Chili',
    description: 'Calabrian red chili, roasted garlic, and tangy crushed tomato ragu.',
    price: 59,
    spiceLevel: 'Hot',
    color: '#A9241B',
  },
  {
    id: 'sauce-alfredo',
    name: 'Creamy Garlic Alfredo',
    description: 'Velvety roasted garlic cream infused with cracked black pepper & nutmeg.',
    price: 69,
    spiceLevel: 'Mild',
    color: '#F3E5C8',
  },
  {
    id: 'sauce-pesto',
    name: 'Basil Pine-Nut Pesto',
    description: 'Fresh Genovese basil blended with toasted pine nuts and extra-virgin olive oil.',
    price: 79,
    spiceLevel: 'Herbal',
    color: '#4F7E3A',
  },
  {
    id: 'sauce-bbq',
    name: 'Smoky Hickory BBQ',
    description: 'Rich molasses-tomato glaze slow-smoked with hickory and paprika.',
    price: 65,
    spiceLevel: 'Medium',
    color: '#7A2E1D',
  },
];

export const PIZZA_CHEESES = [
  {
    id: 'cheese-mozzarella',
    name: 'Fior di Latte Mozzarella',
    description: 'Fresh creamy pulled mozzarella with classic blistered melt.',
    price: 79,
    color: '#FFF6DB',
  },
  {
    id: 'cheese-cheddar-blend',
    name: 'Aged Cheddar & Mozzarella',
    description: 'Sharp 12-month cheddar folded into stretchy mozzarella.',
    price: 95,
    color: '#F9DB7A',
  },
  {
    id: 'cheese-scamorza',
    name: 'Smoked Scamorza',
    description: 'Oak-smoked Southern Italian stretched curd cheese.',
    price: 115,
    color: '#F3D89A',
  },
  {
    id: 'cheese-vegan',
    name: 'Dairy-Free Vegan Mozzarella',
    description: 'Plant-based cashew & coconut mozzarella that melts smoothly.',
    price: 119,
    color: '#FAF3DF',
  },
  {
    id: 'cheese-double-buffalo',
    name: 'Double Buffalo Mozzarella',
    description: 'Extra generous blanket of creamy artisanal buffalo mozzarella.',
    price: 139,
    color: '#FFF9E8',
  },
];

export const PIZZA_VEGETABLES = [
  { id: 'veg-bell-peppers', name: 'Roasted Bell Peppers', price: 35, color: '#EF4444', shape: 'strip' },
  { id: 'veg-olives', name: 'Kalamata Olives', price: 45, color: '#292524', shape: 'ring' },
  { id: 'veg-sweet-corn', name: 'Sweet Golden Corn', price: 30, color: '#FACC15', shape: 'dot' },
  { id: 'veg-red-onions', name: 'Caramelized Red Onions', price: 30, color: '#9333EA', shape: 'ring' },
  { id: 'veg-mushrooms', name: 'Sliced Cremini Mushrooms', price: 45, color: '#A8896C', shape: 'wedge' },
  { id: 'veg-spinach', name: 'Baby Spinach Leaves', price: 35, color: '#15803D', shape: 'leaf' },
  { id: 'veg-jalapenos', name: 'Pickled Jalapeños', price: 35, color: '#4D7C0F', shape: 'ring' },
  { id: 'veg-sun-dried', name: 'Sun-Dried Tomatoes', price: 55, color: '#B91C1C', shape: 'wedge' },
  { id: 'veg-cherry-tomatoes', name: 'Cherry Tomatoes', price: 40, color: '#DC2626', shape: 'dot' },
  { id: 'veg-paneer', name: 'Charred Paneer Cubes', price: 65, color: '#FDE68A', shape: 'cube' },
];

export const AVAILABLE_COUPONS = {
  PIZZORA20: {
    code: 'PIZZORA20',
    type: 'percent',
    value: 20,
    minSubtotal: 599,
    maxDiscount: 250,
    description: '20% off orders above ₹599 (up to ₹250)',
  },
  HOTCRUST: {
    code: 'HOTCRUST',
    type: 'free_delivery',
    value: 0,
    minSubtotal: 499,
    maxDiscount: 49,
    description: 'Free delivery on orders above ₹499',
  },
  WELCOME100: {
    code: 'WELCOME100',
    type: 'flat',
    value: 100,
    minSubtotal: 699,
    maxDiscount: 100,
    description: 'Flat ₹100 off orders above ₹699',
  },
};

export const TAX_RATE = 0.05; // 5% GST
export const STANDARD_DELIVERY_FEE = 49;
export const FREE_DELIVERY_THRESHOLD = 999;

export function calculateCartTotals(items, couponCode = '') {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  if (subtotal === 0) {
    return {
      totalItems: 0,
      subtotal: 0,
      discount: 0,
      deliveryFee: 0,
      tax: 0,
      total: 0,
      appliedCoupon: null,
      couponMessage: '',
    };
  }

  let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  let discount = 0;
  let appliedCoupon = null;
  let couponMessage = '';

  const normalized = couponCode.trim().toUpperCase();
  if (normalized && AVAILABLE_COUPONS[normalized]) {
    const coupon = AVAILABLE_COUPONS[normalized];
    if (subtotal >= coupon.minSubtotal) {
      appliedCoupon = coupon;
      if (coupon.type === 'percent') {
        discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
      } else if (coupon.type === 'flat') {
        discount = coupon.value;
      } else if (coupon.type === 'free_delivery') {
        deliveryFee = 0;
      }
    } else {
      couponMessage = `Add ₹${coupon.minSubtotal - subtotal} more to unlock ${coupon.code}`;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Math.round(discountedSubtotal * TAX_RATE);
  const total = discountedSubtotal + tax + deliveryFee;

  return {
    totalItems,
    subtotal,
    discount,
    deliveryFee,
    tax,
    total,
    appliedCoupon,
    couponMessage,
  };
}
