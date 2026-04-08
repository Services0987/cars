import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import Lightbox from "../components/Lightbox";
import { buildLeadPayload, trackVisitorEvent } from "../lib/utils";
import {
  ChevronLeft, ChevronRight, Phone, Star,
  Gauge, Fuel, Settings, Calendar, Palette, ArrowRight,
  CheckCircle, Share2, Info, ZoomIn
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const slideVariants = {
  enter: (d) => ({ x: d > 0 ? "60%" : "-60%", opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d) => ({ x: d > 0 ? "-60%" : "60%", opacity: 0 }),
};

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [direction, setDirection] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [leadForm, setLeadForm] = useState({ name: "", email: "", phone: "", message: "", inquiry_type: "quote" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchVehicle(); }, [id]);

  const fetchVehicle = async () => {
    try {
      const { data } = await axios.get(`${API}/vehicles/${id}`);
      setVehicle(data);
      trackVisitorEvent(API, {
        event_type: "vehicle_view",
        vehicle_id: data.id,
        vehicle_title: data.title,
      });
      document.title = `${data.title} — BuyCar Edmonton`;
    } catch (e) {
      navigate("/inventory");
    } finally {
      setLoading(false);
    }
  };

  const changeImage = (newIndex) => {
    if (!vehicle) return;
    const images = vehicle.images?.length > 0 ? vehicle.images : [""];
    setDirection(newIndex > activeImage ? 1 : -1);
    setActiveImage((newIndex + images.length) % images.length);
  };

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await axios.post(`${API}/leads`, buildLeadPayload({ ...leadForm, vehicle_id: vehicle.id, vehicle_title: vehicle.title, source: "vehicle_detail" }));
      setSubmitted(true);
    } catch {
      setError("Failed to send. Please call us directly.");
    } finally {
      setSubmitting(false);
    }
  };

  const fmt = (p) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(p);

  if (loading) return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!vehicle) return null;

  const images = vehicle.images?.length > 0 ? vehicle.images : ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80"];
  const savings = vehicle.original_price && vehicle.original_price > vehicle.price ? vehicle.original_price - vehicle.price : null;

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-20" data-testid="vehicle-detail-page">
      {lightboxOpen && (
        <AnimatePresence>
          <Lightbox images={images} initialIndex={activeImage} onClose={() => setLightboxOpen(false)} />
        </AnimatePresence>
      )}

      {/* Breadcrumb */}
      <div className="bg-[#111111] border-b border-white/5 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-white/30">
          <Link to="/" className="hover:text-white/60 transition-colors">Home</Link>
          <span>/</span>
          <Link to="/inventory" className="hover:text-white/60 transition-colors">Inventory</Link>
          <span>/</span>
          <span className="text-white/60">{vehicle.title}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left: Images + Details */}
          <div className="lg:col-span-2">
            {/* Gallery */}
            <div className="mb-6" data-testid="vehicle-gallery">
              <div
                className="relative rounded-sm overflow-hidden h-72 md:h-[440px] bg-[#111111] cursor-pointer group"
                onClick={() => setLightboxOpen(true)}
              >
                <AnimatePresence custom={direction} mode="wait">
                  <motion.img
                    key={activeImage}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: "spring", stiffness: 320, damping: 38 }}
                    src={images[activeImage]}
                    alt={`${vehicle.title} - photo ${activeImage + 1}`}
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                </AnimatePresence>

                {/* Zoom hint */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-black/60 border border-white/20 rounded-sm px-3 py-2 flex items-center gap-2">
                    <ZoomIn size={15} className="text-[#C9A84C]" />
                    <span className="text-white text-xs font-medium">Click to enlarge</span>
                  </div>
                </div>

                {vehicle.status === "sold" && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <span className="bg-red-600 text-white font-black text-2xl px-8 py-3 rotate-[-15deg] rounded-sm">SOLD</span>
                  </div>
                )}

                {/* Badges */}
                <div className="absolute top-3 left-3 flex gap-2" onClick={e => e.stopPropagation()}>
                  {vehicle.is_featured && (
                    <span className="flex items-center gap-1 bg-[#C9A84C] text-black text-xs font-black px-2 py-1 rounded-sm">
                      <Star size={10} fill="currentColor" /> Featured
                    </span>
                  )}
                  <span className={`text-xs font-semibold px-2 py-1 rounded-sm capitalize ${vehicle.condition === "new" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400"}`}>
                    {vehicle.condition}
                  </span>
                </div>

                {savings && <div className="absolute top-3 right-3 bg-emerald-500 text-white text-xs font-bold px-2 py-1 rounded-sm" onClick={e => e.stopPropagation()}>Save {fmt(savings)}</div>}

                {/* Nav arrows */}
                {images.length > 1 && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
                      onClick={(e) => { e.stopPropagation(); changeImage(activeImage - 1); }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 backdrop-blur-sm border border-white/10 hover:border-[#C9A84C]/50 hover:bg-[#C9A84C]/10 text-white rounded-sm flex items-center justify-center transition-all"
                      data-testid="prev-image-btn"
                    >
                      <ChevronLeft size={20} />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
                      onClick={(e) => { e.stopPropagation(); changeImage(activeImage + 1); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 backdrop-blur-sm border border-white/10 hover:border-[#C9A84C]/50 hover:bg-[#C9A84C]/10 text-white rounded-sm flex items-center justify-center transition-all"
                      data-testid="next-image-btn"
                    >
                      <ChevronRight size={20} />
                    </motion.button>
                    <div className="absolute bottom-3 right-3 bg-black/60 text-white/70 text-xs px-2 py-1 rounded-sm font-mono">
                      {activeImage + 1}/{images.length}
                    </div>
                  </>
                )}

                {/* Dot indicators */}
                {images.length > 1 && images.length <= 10 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5" onClick={e => e.stopPropagation()}>
                    {images.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => changeImage(i)}
                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${i === activeImage ? "bg-[#C9A84C] w-4" : "bg-white/40"}`}
                        data-testid={`dot-${i}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ scale: 1.04 }}
                      onClick={() => { setDirection(i > activeImage ? 1 : -1); setActiveImage(i); }}
                      className={`flex-shrink-0 w-20 h-14 rounded-sm overflow-hidden border-2 transition-all ${i === activeImage ? "border-[#C9A84C]" : "border-transparent opacity-50 hover:opacity-80"}`}
                      data-testid={`thumbnail-${i}`}
                    >
                      <img src={img} alt={`thumb ${i+1}`} className="w-full h-full object-cover" />
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            {/* Title + Price */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6">
              <div className="flex items-start justify-between gap-4 mb-3">
                <h1 className="text-2xl md:text-3xl font-black font-heading text-white leading-tight" data-testid="detail-title">{vehicle.title}</h1>
                <button className="p-2 border border-white/10 rounded-sm text-white/30 hover:text-[#C9A84C] hover:border-[#C9A84C]/30 transition-colors">
                  <Share2 size={15} />
                </button>
              </div>
              <div className="flex items-end gap-3 mb-1">
                <span className="text-white font-black text-3xl font-heading" data-testid="detail-price">{fmt(vehicle.price)}</span>
                {vehicle.original_price && vehicle.original_price > vehicle.price && (
                  <>
                    <span className="text-white/25 line-through text-lg">{fmt(vehicle.original_price)}</span>
                    <span className="bg-emerald-500/15 text-emerald-400 text-sm font-bold px-2 py-0.5 rounded-sm">Save {fmt(savings)}</span>
                  </>
                )}
              </div>
              <p className="text-white/30 text-sm">+ taxes & fees &nbsp;·&nbsp; {vehicle.stock_number ? `Stock #${vehicle.stock_number}` : ""} &nbsp;·&nbsp; Edmonton, AB</p>
            </motion.div>

            {/* Specs grid */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8" data-testid="vehicle-specs">
              {[
                { icon: Calendar, label: "Year", value: vehicle.year },
                { icon: Gauge,    label: "Mileage", value: vehicle.mileage != null ? `${vehicle.mileage.toLocaleString()} km` : "0 km" },
                { icon: Fuel,     label: "Fuel", value: vehicle.fuel_type },
                { icon: Settings, label: "Trans.", value: vehicle.transmission?.split(" ")[0] },
                { icon: Palette,  label: "Colour", value: vehicle.color || "—" },
                { icon: Info,     label: "Engine", value: vehicle.engine || "—" },
                { icon: Info,     label: "Body", value: vehicle.body_type },
                { icon: Info,     label: "Condition", value: vehicle.condition === "new" ? "New" : "Used" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-[#111111] border border-white/8 rounded-sm p-3">
                  <Icon size={13} className="text-[#C9A84C] mb-1.5" />
                  <p className="text-white/35 text-xs mb-0.5">{label}</p>
                  <p className="text-white font-semibold text-sm capitalize">{value}</p>
                </div>
              ))}
            </motion.div>

            {/* Description */}
            {vehicle.description && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mb-8">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-4 h-px bg-[#C9A84C]" />
                  <h3 className="text-white font-bold text-base font-heading">About This Vehicle</h3>
                </div>
                <p className="text-white/65 text-sm leading-relaxed">{vehicle.description}</p>
              </motion.div>
            )}

            {/* Features */}
            {vehicle.features?.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mb-8" data-testid="vehicle-features">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-4 h-px bg-[#C9A84C]" />
                  <h3 className="text-white font-bold text-base font-heading">Features & Options</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {vehicle.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-white/65">
                      <CheckCircle size={12} className="text-[#C9A84C] shrink-0" /> {f}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Right: Lead Form */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4">
              <div className="bg-[#111111] border border-white/10 rounded-sm p-5">
                <h3 className="text-white font-bold font-heading mb-4">Interested?</h3>
                <div className="space-y-2">
                  <a href="tel:7804628300"
                    className="w-full flex items-center justify-center gap-2 bg-[#C9A84C] hover:bg-[#A88930] text-black font-bold py-3.5 rounded-sm transition-all btn-pulse"
                    data-testid="call-dealer-btn">
                    <Phone size={16} /> Call (780) 462-8300
                  </a>
                  <Link to="/financing"
                    className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium py-3 rounded-sm transition-colors text-sm"
                    data-testid="finance-btn">
                    Calculate Monthly Payment
                  </Link>
                </div>
              </div>

              <div className="bg-[#111111] border border-white/10 rounded-sm p-5" data-testid="lead-form">
                {submitted ? (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4" data-testid="lead-form-success">
                    <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle size={26} className="text-emerald-400" />
                    </div>
                    <h4 className="text-white font-bold font-heading mb-1">Request Sent!</h4>
                    <p className="text-white/40 text-sm">We'll contact you within 2 hours.</p>
                  </motion.div>
                ) : (
                  <>
                    <h3 className="text-white font-bold font-heading mb-1 text-sm">Request Info</h3>
                    <p className="text-white/30 text-xs mb-4">Quote, test drive, or financing</p>
                    {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-sm mb-3">{error}</div>}
                    <form onSubmit={handleLeadSubmit} className="space-y-2.5">
                      <div className="flex gap-2 mb-3">
                        {[{ v: "quote", l: "Quote" }, { v: "test_drive", l: "Test Drive" }, { v: "financing", l: "Finance" }].map(({ v, l }) => (
                          <button key={v} type="button" onClick={() => setLeadForm(p => ({ ...p, inquiry_type: v }))}
                            className={`flex-1 text-xs py-2 rounded-sm border font-semibold transition-all ${leadForm.inquiry_type === v ? "bg-[#C9A84C] border-[#C9A84C] text-black" : "border-white/10 text-white/40 hover:border-white/20"}`}
                            data-testid={`inquiry-type-${v}`}>{l}</button>
                        ))}
                      </div>
                      {["Full Name", "Email Address", "Phone Number"].map((ph, i) => (
                        <input key={ph} required={i < 2} placeholder={ph} type={i === 1 ? "email" : "text"}
                          value={[leadForm.name, leadForm.email, leadForm.phone][i]}
                          onChange={e => setLeadForm(p => ({ ...p, [["name","email","phone"][i]]: e.target.value }))}
                          className="w-full bg-[#181818] border border-white/8 text-white placeholder-white/25 px-3 py-2.5 rounded-sm text-sm"
                          data-testid={`lead-${["name","email","phone"][i]}-input`} />
                      ))}
                      <textarea placeholder="Questions? (optional)" value={leadForm.message}
                        onChange={e => setLeadForm(p => ({ ...p, message: e.target.value }))}
                        rows={2} className="w-full bg-[#181818] border border-white/8 text-white placeholder-white/25 px-3 py-2.5 rounded-sm text-sm resize-none"
                        data-testid="lead-message-input" />
                      <button type="submit" disabled={submitting}
                        className="w-full bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-50 text-black font-bold py-3 rounded-sm transition-all flex items-center justify-center gap-2"
                        data-testid="lead-submit-btn">
                        {submitting ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <>Send Request <ArrowRight size={14} /></>}
                      </button>
                    </form>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {["AMVIC Licensed","No Hidden Fees","Test Drive Ready","Trade-In Welcome"].map(t => (
                  <div key={t} className="flex items-center gap-1.5 text-xs text-white/40 bg-[#111111] border border-white/8 rounded-sm px-2.5 py-2">
                    <CheckCircle size={10} className="text-emerald-400 shrink-0" /> {t}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
