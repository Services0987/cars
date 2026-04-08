import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import VehicleCard from "../components/VehicleCard";
import {
  Search, ChevronRight, Star, Shield, Clock, Users,
  Truck, Car, Zap, DollarSign, Phone, ArrowRight, CheckCircle
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BODY_TYPES = [
  { label: "Trucks", value: "Truck", icon: Truck, desc: "Work & adventure" },
  { label: "SUVs", value: "SUV", icon: Car, desc: "Family & style" },
  { label: "Sedans", value: "Sedan", icon: Car, desc: "Comfort & efficiency" },
  { label: "Electric", value: "", fuelType: "Electric", icon: Zap, desc: "Future of driving" },
  { label: "Under $30K", value: "", maxPrice: 30000, icon: DollarSign, desc: "Budget friendly" },
];

const STATS = [
  { value: "500+", label: "Vehicles Sold" },
  { value: "4.9★", label: "Customer Rating" },
  { value: "15+", label: "Years in Edmonton" },
  { value: "24h", label: "Response Time" },
];

const TESTIMONIALS = [
  { name: "Sarah M.", location: "Edmonton, AB", rating: 5, text: "Found my dream RAV4 in 2 days. The team was incredibly helpful, no pressure sales tactics, and they got me a great financing rate. Highly recommend!" },
  { name: "James T.", location: "St. Albert, AB", rating: 5, text: "Traded in my old truck and got a 2024 F-150. The whole process was smooth and transparent. Best car buying experience I've had in Edmonton." },
  { name: "Priya K.", location: "Sherwood Park, AB", rating: 5, text: "As a first-time buyer, I was nervous but they walked me through everything. Got pre-approved online and drove home the same day. Amazing service!" },
];

const WHY_US = [
  { icon: Shield, title: "AMVIC Licensed", desc: "Fully licensed and regulated Alberta dealer" },
  { icon: Star, title: "Top Rated", desc: "4.9/5 stars from 400+ verified reviews" },
  { icon: Clock, title: "Fast Process", desc: "Get approved and drive home same day" },
  { icon: Users, title: "Local Experts", desc: "Edmonton-based team who knows Alberta roads" },
];

export default function Home() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCondition, setFilterCondition] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "BuyCar Edmonton | New & Used Cars, Trucks, SUVs For Sale Edmonton AB";
    fetchFeatured();
  }, []);

  const fetchFeatured = async () => {
    try {
      const { data } = await axios.get(`${API}/vehicles`, { params: { featured: true, limit: 6 } });
      setFeatured(data.vehicles || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.set("search", searchQuery);
    if (filterCondition !== "all") params.set("condition", filterCondition);
    navigate(`/inventory?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* ─── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden" data-testid="hero-section">
        {/* Background image */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1761169331343-df176a83c8a9?crop=entropy&cs=srgb&fm=jpg&w=1920&q=80"
            alt="Luxury car hero"
            className="w-full h-full object-cover"
          />
          <div className="hero-overlay absolute inset-0" />
          <div className="absolute inset-0 bg-black/40" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-28 pb-20 w-full">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex items-center gap-2 mb-6"
            >
              <div className="w-8 h-px bg-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em]">Edmonton's #1 Auto Dealer</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black font-heading text-white leading-[0.95] tracking-tight mb-6"
            >
              Your Next<br />
              <span className="text-gradient-red">Dream Car</span><br />
              Starts Here.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="text-white/70 text-lg mb-10 max-w-xl leading-relaxed"
            >
              New, used, trucks, SUVs, and electric vehicles. Fast financing. Zero pressure. 
              Serving Edmonton and all of Alberta since 2009.
            </motion.p>

            {/* Search form */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="bg-black/50 backdrop-blur-xl border border-white/10 rounded-sm p-4"
              data-testid="hero-search-form"
            >
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search make, model, or keyword..."
                    className="w-full bg-white/5 border border-white/10 text-white placeholder-white/30 pl-10 pr-4 py-3 rounded-sm text-sm focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all"
                    data-testid="hero-search-input"
                  />
                </div>
                <select
                  value={filterCondition}
                  onChange={(e) => setFilterCondition(e.target.value)}
                  className="bg-white/5 border border-white/10 text-white py-3 px-4 rounded-sm text-sm appearance-none cursor-pointer"
                  data-testid="hero-condition-select"
                >
                  <option value="all" className="bg-[#1A1A1A]">All Vehicles</option>
                  <option value="new" className="bg-[#1A1A1A]">New Only</option>
                  <option value="used" className="bg-[#1A1A1A]">Used Only</option>
                </select>
                <button
                  type="submit"
                  className="bg-[#C9A84C] hover:bg-[#A88930] text-white font-bold px-8 py-3 rounded-sm transition-all duration-200 flex items-center gap-2 justify-center whitespace-nowrap"
                  data-testid="hero-search-btn"
                >
                  <Search size={16} /> Search
                </button>
              </form>

              {/* Quick filters */}
              <div className="flex flex-wrap gap-2 mt-3">
                {["F-150", "RAV4", "Silverado", "Model Y", "Mustang", "Civic"].map((term) => (
                  <button
                    key={term}
                    onClick={() => { setSearchQuery(term); }}
                    className="text-white/40 hover:text-white text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1 rounded-sm transition-all"
                    data-testid={`quick-filter-${term.toLowerCase()}`}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mt-8"
            >
              <Link
                to="/inventory"
                className="flex items-center gap-2 text-white font-semibold hover:text-[#C9A84C] transition-colors group"
                data-testid="hero-browse-all"
              >
                Browse All Inventory <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/financing"
                className="flex items-center gap-2 text-white/60 hover:text-white text-sm transition-colors"
                data-testid="hero-financing-link"
              >
                <CheckCircle size={14} className="text-emerald-400" /> Get Pre-Approved Today
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-xl border-t border-white/10"
        >
          <div className="max-w-7xl mx-auto px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-white font-black text-2xl font-heading">{stat.value}</p>
                <p className="text-white/50 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ─── BROWSE BY TYPE ───────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0A0A0A]" data-testid="browse-types-section">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10"
          >
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Browse</p>
            <h2 className="text-3xl sm:text-4xl font-black font-heading text-white">Find Your Perfect Match</h2>
          </motion.div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {BODY_TYPES.map((type, i) => (
              <motion.div
                key={type.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <Link
                  to={`/inventory${type.maxPrice ? `?max_price=${type.maxPrice}` : type.fuelType ? `?fuel_type=${type.fuelType}` : `?body_type=${type.value}`}`}
                  className="flex flex-col items-center gap-3 p-5 bg-[#141414] border border-white/10 rounded-sm hover:border-[#C9A84C]/40 hover:bg-[#1A1A1A] transition-all group cursor-pointer"
                  data-testid={`browse-type-${type.label.toLowerCase()}`}
                >
                  <div className="w-12 h-12 bg-[#C9A84C]/10 group-hover:bg-[#C9A84C]/20 rounded-sm flex items-center justify-center transition-colors">
                    <type.icon size={22} className="text-[#C9A84C]" />
                  </div>
                  <div className="text-center">
                    <p className="text-white font-semibold text-sm">{type.label}</p>
                    <p className="text-white/40 text-xs mt-0.5">{type.desc}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURED VEHICLES ────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0A0A0A]" data-testid="featured-section">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Hot Deals</p>
              <h2 className="text-3xl sm:text-4xl font-black font-heading text-white">Featured Vehicles</h2>
            </motion.div>
            <Link
              to="/inventory"
              className="hidden md:flex items-center gap-2 text-white/60 hover:text-white text-sm transition-colors"
              data-testid="view-all-vehicles-link"
            >
              View all <ChevronRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-80 skeleton rounded-sm" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((v, i) => (
                <VehicleCard key={v.id} vehicle={v} index={i} />
              ))}
            </div>
          )}

          <div className="text-center mt-10">
            <Link
              to="/inventory"
              className="inline-flex items-center gap-2 bg-white/5 border border-white/10 hover:border-[#C9A84C]/40 text-white font-semibold px-8 py-3 rounded-sm transition-all hover:bg-white/10"
              data-testid="all-inventory-btn"
            >
              See All Available Vehicles <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── WHY BUYCAR ───────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0A0A0A] border-y border-white/5" data-testid="why-us-section">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Why Us</p>
            <h2 className="text-3xl sm:text-4xl font-black font-heading text-white">The BuyCar Edmonton Difference</h2>
            <p className="text-white/50 mt-3 max-w-xl mx-auto">
              We're not just a dealership. We're your neighbour, your advisor, and your advocate.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_US.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 bg-[#141414] border border-white/10 rounded-sm hover:border-[#C9A84C]/30 transition-colors"
              >
                <div className="w-12 h-12 bg-[#C9A84C]/10 rounded-sm flex items-center justify-center mb-5">
                  <item.icon size={22} className="text-[#C9A84C]" />
                </div>
                <h3 className="text-white font-bold text-base font-heading mb-2">{item.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TESTIMONIALS ─────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0A0A0A]" data-testid="testimonials-section">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Reviews</p>
            <h2 className="text-3xl sm:text-4xl font-black font-heading text-white">What Edmonton Drivers Say</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 bg-[#141414] border border-white/10 rounded-sm"
                data-testid={`testimonial-${i}`}
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} size={14} className="text-[#C9A84C]" fill="#C9A84C" />
                  ))}
                </div>
                <p className="text-white/80 text-sm leading-relaxed mb-5 italic">"{t.text}"</p>
                <div>
                  <p className="text-white font-semibold text-sm">{t.name}</p>
                  <p className="text-white/40 text-xs">{t.location}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA BANDS ────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#141414]" data-testid="cta-section">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Financing CTA */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden bg-[#C9A84C] rounded-sm p-8"
          >
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full" />
            <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-black/20 rounded-full" />
            <div className="relative z-10">
              <DollarSign size={28} className="text-white/80 mb-4" />
              <h3 className="text-white font-black text-2xl font-heading mb-2">Get Pre-Approved Today</h3>
              <p className="text-white/80 text-sm mb-6 leading-relaxed">
                Finance your next vehicle with our fast online approval. Bad credit? No problem — we work with all credit types.
              </p>
              <Link
                to="/financing"
                className="inline-flex items-center gap-2 bg-white text-[#C9A84C] font-bold px-6 py-3 rounded-sm hover:bg-white/90 transition-colors"
                data-testid="cta-financing-btn"
              >
                Apply Now <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>

          {/* Trade-in CTA */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden bg-[#1A1A1A] border border-white/10 rounded-sm p-8"
          >
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[#C9A84C]/5 rounded-full" />
            <div className="relative z-10">
              <Truck size={28} className="text-[#C9A84C] mb-4" />
              <h3 className="text-white font-black text-2xl font-heading mb-2">What's Your Car Worth?</h3>
              <p className="text-white/60 text-sm mb-6 leading-relaxed">
                Get a free trade-in estimate in minutes. We offer top dollar for your vehicle — more than CarMax and private sales.
              </p>
              <Link
                to="/trade-in"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold px-6 py-3 rounded-sm transition-colors"
                data-testid="cta-tradein-btn"
              >
                Get Free Estimate <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── CONTACT STRIP ────────────────────────────────────────────────── */}
      <section className="py-16 bg-[#0A0A0A] border-t border-white/5" data-testid="contact-strip">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-white font-black text-2xl font-heading">Ready to Drive Your Dream Car?</h3>
            <p className="text-white/50 text-sm mt-1">Talk to our team today. No pressure. Just honest advice.</p>
          </div>
          <div className="flex gap-4">
            <a
              href="tel:7804628300"
              className="flex items-center gap-2 bg-[#C9A84C] hover:bg-[#A88930] text-white font-bold px-6 py-3 rounded-sm transition-all"
              data-testid="strip-call-btn"
            >
              <Phone size={16} /> Call Now
            </a>
            <Link
              to="/contact"
              className="flex items-center gap-2 border border-white/20 hover:border-white/40 text-white font-semibold px-6 py-3 rounded-sm transition-colors"
              data-testid="strip-contact-btn"
            >
              Send Message
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
