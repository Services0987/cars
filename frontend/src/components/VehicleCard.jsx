import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Fuel, Gauge, Settings, Star, ArrowRight } from "lucide-react";

export default function VehicleCard({ vehicle, index = 0 }) {
  const {
    id, title, price, original_price,
    mileage, condition, fuel_type, transmission,
    images, status, is_featured, color
  } = vehicle;

  const imageUrl = images?.length > 0
    ? images[0]
    : "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80";

  const fmt = (p) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(p);
  const savings = original_price && original_price > price ? original_price - price : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.07 }}
      className="group relative bg-[#111111] border border-white/8 rounded-sm overflow-hidden card-hover"
      data-testid={`vehicle-card-${id}`}
    >
      {/* Image — click opens vehicle detail */}
      <Link to={`/vehicle/${id}`} className="block relative h-52 img-zoom overflow-hidden">
        <picture>
          <source srcSet={`${imageUrl}?format=webp`} type="image/webp" />
          <img
            src={imageUrl}
            alt={`${title} - Premium luxury vehicle available for test drive at BuyCar Edmonton`}
            className="w-full h-full object-cover"
            loading="lazy"
            width="800"
            height="600"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent opacity-60" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {is_featured && (
            <span className="flex items-center gap-1 bg-[#C9A84C] text-black text-xs font-black px-2 py-1 rounded-sm" data-testid="featured-badge">
              <Star size={10} fill="currentColor" /> Featured
            </span>
          )}
          <span className={`text-xs font-semibold px-2 py-1 rounded-sm capitalize ${
            condition === "new" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400"
          }`}>{condition === "new" ? "New" : "Used"}</span>
        </div>

        {/* Sold overlay */}
        {status === "sold" && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="bg-red-600 text-white font-black text-lg px-6 py-2 rotate-[-15deg] rounded-sm">SOLD</span>
          </div>
        )}

        {/* Savings */}
        {savings && status !== "sold" && (
          <div className="absolute bottom-3 right-3 bg-emerald-500 text-white text-xs font-bold px-2 py-1 rounded-sm">
            Save {fmt(savings)}
          </div>
        )}

        {/* Hover hint */}
        <div className="absolute inset-0 flex items-end justify-center pb-3 opacity-0 group-hover:opacity-100 transition-all duration-300">
          <span className="bg-black/70 text-white/80 text-xs px-3 py-1 rounded-sm backdrop-blur-sm">View Details</span>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        <div className="mb-3">
          <h3 className="text-white font-bold text-base font-heading leading-tight group-hover:text-[#C9A84C] transition-colors duration-200" data-testid="vehicle-title">
            {title}
          </h3>
          {color && <p className="text-white/35 text-xs mt-0.5">{color}</p>}
        </div>

        {/* Specs */}
        <div className="flex flex-wrap gap-3 mb-4">
          {mileage != null ? (
            <span className="flex items-center gap-1.5 text-white/45 text-xs"><Gauge size={12} /> {mileage.toLocaleString()} km</span>
          ) : (
            <span className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium"><Gauge size={12} /> 0 km</span>
          )}
          <span className="flex items-center gap-1.5 text-white/45 text-xs"><Fuel size={12} /> {fuel_type}</span>
          <span className="flex items-center gap-1.5 text-white/45 text-xs"><Settings size={12} /> {transmission?.split(" ")[0]}</span>
        </div>

        {/* Price + CTA */}
        <div className="flex items-end justify-between">
          <div>
            {original_price && original_price > price && (
              <p className="text-white/25 text-xs line-through">{fmt(original_price)}</p>
            )}
            <p className="text-white font-black text-xl font-heading" data-testid="vehicle-price">{fmt(price)}</p>
            <p className="text-white/30 text-xs">+ taxes & fees</p>
          </div>
          {status !== "sold" ? (
            <Link
              to={`/vehicle/${id}`}
              className="flex items-center gap-1.5 bg-[#C9A84C] hover:bg-[#A88930] text-black text-xs font-bold px-4 py-2.5 rounded-sm transition-all duration-200"
              data-testid={`vehicle-details-btn-${id}`}
            >
              View <ArrowRight size={12} />
            </Link>
          ) : (
            <span className="text-white/25 text-xs border border-white/10 px-3 py-2 rounded-sm">Sold</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
