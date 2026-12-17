import { motion } from 'framer-motion';

const TOPPING_SLOTS = [
  { x: 145, y: 105, rot: 12 },
  { x: 215, y: 112, rot: -20 },
  { x: 112, y: 165, rot: 35 },
  { x: 180, y: 155, rot: -15 },
  { x: 245, y: 170, rot: 45 },
  { x: 135, y: 222, rot: -30 },
  { x: 205, y: 228, rot: 18 },
  { x: 175, y: 192, rot: 8 },
  { x: 178, y: 92, rot: -10 },
  { x: 230, y: 205, rot: 25 },
];

function renderToppingShape(veg, slot, key) {
  const { x, y, rot } = slot;
  if (veg.shape === 'ring') {
    return (
      <circle
        key={key}
        cx={x}
        cy={y}
        r={8}
        fill="none"
        stroke={veg.color}
        strokeWidth="4"
      />
    );
  }
  if (veg.shape === 'cube') {
    return (
      <rect
        key={key}
        x={x - 7}
        y={y - 7}
        width="14"
        height="14"
        rx="3"
        fill={veg.color}
        stroke="#CA8A04"
        strokeWidth="1"
        transform={`rotate(${rot} ${x} ${y})`}
      />
    );
  }
  if (veg.shape === 'strip') {
    return (
      <rect
        key={key}
        x={x - 10}
        y={y - 3}
        width="20"
        height="6"
        rx="3"
        fill={veg.color}
        transform={`rotate(${rot} ${x} ${y})`}
      />
    );
  }
  if (veg.shape === 'leaf') {
    return (
      <ellipse
        key={key}
        cx={x}
        cy={y}
        rx="9"
        ry="5"
        fill={veg.color}
        transform={`rotate(${rot} ${x} ${y})`}
      />
    );
  }
  if (veg.shape === 'wedge') {
    return (
      <path
        key={key}
        d={`M ${x - 8} ${y + 4} Q ${x} ${y - 10} ${x + 8} ${y + 4} Z`}
        fill={veg.color}
        transform={`rotate(${rot} ${x} ${y})`}
      />
    );
  }
  return <circle key={key} cx={x} cy={y} r={5.5} fill={veg.color} />;
}

export function PizzaVisualizer({ base, sauce, cheese, vegetables = [] }) {
  const rimColor = base?.rimColor || '#D4A373';
  const crustColor = base?.crustColor || '#E8C58E';

  return (
    <div className="relative flex flex-col items-center justify-center py-2">
      <motion.svg
        viewBox="0 0 360 340"
        className="w-56 h-56 sm:w-64 sm:h-64 drop-shadow-xl"
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        {/* Wooden peel / board shadow */}
        <circle cx="180" cy="175" r="142" fill="#171717" fillOpacity="0.12" />
        <circle cx="180" cy="168" r="140" fill="#2A2420" />
        <circle cx="180" cy="168" r="133" fill="none" stroke="#FF6B2C" strokeOpacity="0.25" strokeWidth="1.5" />

        {/* Crust Rim & Base */}
        <circle cx="180" cy="168" r="120" fill={rimColor} />
        <circle cx="180" cy="168" r="106" fill={crustColor} />

        {/* Sauce Layer */}
        {sauce && (
          <motion.circle
            key={sauce.id}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.95 }}
            cx="180"
            cy="168"
            r="96"
            fill={sauce.color}
          />
        )}

        {/* Cheese Layer */}
        {cheese && (
          <motion.g
            key={cheese.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
          >
            <circle cx="180" cy="168" r="88" fill={cheese.color} fillOpacity="0.88" />
            <circle cx="145" cy="130" r="22" fill={cheese.color} />
            <circle cx="215" cy="136" r="20" fill={cheese.color} />
            <circle cx="165" cy="205" r="24" fill={cheese.color} />
            <circle cx="210" cy="198" r="18" fill={cheese.color} />
          </motion.g>
        )}

        {/* Vegetables Layer */}
        {vegetables.map((veg, vegIndex) => {
          const slotA = TOPPING_SLOTS[(vegIndex * 2) % TOPPING_SLOTS.length];
          const slotB = TOPPING_SLOTS[(vegIndex * 2 + 5) % TOPPING_SLOTS.length];
          return (
            <g key={veg.id}>
              {renderToppingShape(veg, slotA, `${veg.id}-a`)}
              {renderToppingShape(veg, slotB, `${veg.id}-b`)}
            </g>
          );
        })}

        {/* Subtle Slice Guide Lines */}
        <g stroke="#171717" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="4 4">
          <line x1="180" y1="54" x2="180" y2="282" />
          <line x1="66" y1="168" x2="294" y2="168" />
          <line x1="99" y1="87" x2="261" y2="249" />
          <line x1="261" y1="87" x2="99" y2="249" />
        </g>
      </motion.svg>
    </div>
  );
}
