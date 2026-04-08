import React, { useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Link } from "react-router-dom";
import { TrendingUp, CheckCircle, ArrowRight, Car } from "lucide-react";
import { buildLeadPayload } from "../lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - i);
const CONDITIONS_MAP = { excellent: 1.0, good: 0.85, fair: 0.70, poor: 0.55 };

export default function TradeIn() {
  const [form, setForm] = useState({ make: "", model: "", year: CURRENT_YEAR - 3, mileage: 50000, condition: "good" });
  const [estimate, setEstimate] = useState(null);
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);

  const BASE_PRICES = {
    Ford: 28000, Toyota: 30000, Honda: 27000, Chevrolet: 29000, GMC: 31000,
    Ram: 32000, Jeep: 27000, Hyundai: 22000, Kia: 21000, BMW: 40000,
    Mercedes: 42000, Tesla: 45000, Dodge: 26000, Nissan: 24000, Volkswagen: 25000,
  };

  const calculateEstimate = (e) => {
    e.preventDefault();
    const base = BASE_PRICES[form.make] || 25000;
    const ageFactor = Math.max(0.3, 1 - (CURRENT_YEAR - form.year) * 0.1);
    const mileageFactor = Math.max(0.5, 1 - (form.mileage / 200000) * 0.5);
    const condFactor = CONDITIONS_MAP[form.condition] || 0.85;
    const estValue = base * ageFactor * mileageFactor * condFactor;
    const low = Math.round(estValue * 0.9 / 500) * 500;
    const high = Math.round(estValue * 1.1 / 500) * 500;
    setEstimate({ low, high, mid: Math.round((low + high) / 2) });
    setStep(2);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/leads`, buildLeadPayload({
        name: contactForm.name,
        email: contactForm.email,
        phone: contactForm.phone,
        inquiry_type: "general",
        message: `Trade-In: ${form.year} ${form.make} ${form.model}, ${form.mileage.toLocaleString()} km, ${form.condition} condition. Estimate: $${estimate?.low?.toLocaleString()} - $${estimate?.high?.toLocaleString()}`,
        source: "trade_in_page",
      }));
      setSubmitted(true);
    } catch (e) {
      alert("Error submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const fmt = (v) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24" data-testid="tradein-page">
      <div className="bg-[#141414] border-b border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Trade-In</p>
            <h1 className="text-4xl font-black font-heading text-white mb-3">What's Your Car Worth?</h1>
            <p className="text-white/50">Get an instant trade-in estimate. We offer top dollar — more than private sales.</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-12">
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[#141414] border border-white/10 rounded-sm p-8" data-testid="tradein-form">
            <div className="flex items-center gap-3 mb-6">
              <Car size={24} className="text-[#C9A84C]" />
              <h2 className="text-xl font-black font-heading text-white">Your Vehicle Details</h2>
            </div>
            <form onSubmit={calculateEstimate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-white/50 text-xs uppercase tracking-widest block mb-2">Make</label>
                  <select required value={form.make} onChange={e => setForm(p => ({ ...p, make: e.target.value }))}
                    className="w-full bg-[#1A1A1A] border border-white/10 text-white px-4 py-3 rounded-sm appearance-none" data-testid="tradein-make">
                    <option value="" className="bg-[#1A1A1A]">Select Make</option>
                    {Object.keys(BASE_PRICES).map(m => <option key={m} value={m} className="bg-[#1A1A1A]">{m}</option>)}
                    <option value="Other" className="bg-[#1A1A1A]">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-white/50 text-xs uppercase tracking-widest block mb-2">Model</label>
                  <input required value={form.model} onChange={e => setForm(p => ({ ...p, model: e.target.value }))}
                    placeholder="e.g., F-150, Civic, RAV4"
                    className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm" data-testid="tradein-model" />
                </div>
                <div>
                  <label className="text-white/50 text-xs uppercase tracking-widest block mb-2">Year</label>
                  <select value={form.year} onChange={e => setForm(p => ({ ...p, year: parseInt(e.target.value) }))}
                    className="w-full bg-[#1A1A1A] border border-white/10 text-white px-4 py-3 rounded-sm appearance-none" data-testid="tradein-year">
                    {YEARS.map(y => <option key={y} value={y} className="bg-[#1A1A1A]">{y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-white/50 text-xs uppercase tracking-widest block mb-2">Mileage (km)</label>
                  <input type="number" value={form.mileage} onChange={e => setForm(p => ({ ...p, mileage: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-[#1A1A1A] border border-white/10 text-white px-4 py-3 rounded-sm" data-testid="tradein-mileage" />
                </div>
              </div>
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest block mb-3">Vehicle Condition</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { value: "excellent", label: "Excellent", desc: "Like new" },
                    { value: "good", label: "Good", desc: "Minor wear" },
                    { value: "fair", label: "Fair", desc: "Some issues" },
                    { value: "poor", label: "Poor", desc: "Needs work" },
                  ].map(c => (
                    <button type="button" key={c.value} onClick={() => setForm(p => ({ ...p, condition: c.value }))}
                      className={`p-3 border rounded-sm text-center transition-all ${form.condition === c.value ? "bg-[#C9A84C] border-[#C9A84C] text-white" : "border-white/10 text-white/60 hover:border-white/30"}`}
                      data-testid={`condition-${c.value}`}>
                      <p className="font-semibold text-sm">{c.label}</p>
                      <p className="text-xs opacity-70">{c.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit"
                className="w-full bg-[#C9A84C] hover:bg-[#A88930] text-white font-bold py-4 rounded-sm transition-all flex items-center justify-center gap-2 text-lg"
                data-testid="get-estimate-btn">
                <TrendingUp size={20} /> Get My Estimate
              </button>
            </form>
          </motion.div>
        )}

        {step === 2 && estimate && !submitted && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <div className="bg-[#141414] border border-[#C9A84C]/30 rounded-sm p-8 mb-6 text-center" data-testid="tradein-estimate">
              <p className="text-white/50 text-sm mb-2">Estimated Trade-In Value for your {form.year} {form.make} {form.model}</p>
              <div className="flex items-center justify-center gap-4 my-4">
                <span className="text-white/40 text-2xl">{fmt(estimate.low)}</span>
                <span className="text-[#C9A84C] font-black text-5xl font-heading">–</span>
                <span className="text-white/40 text-2xl">{fmt(estimate.high)}</span>
              </div>
              <p className="text-[#C9A84C] font-black text-4xl font-heading mb-2">{fmt(estimate.mid)}</p>
              <p className="text-white/30 text-xs">Estimated market value. Final price subject to in-person inspection.</p>
            </div>

            <div className="bg-[#141414] border border-white/10 rounded-sm p-8" data-testid="tradein-contact-form">
              <h3 className="text-white font-bold text-xl font-heading mb-1">Lock In Your Estimate</h3>
              <p className="text-white/50 text-sm mb-6">Enter your details and we'll confirm your trade-in value today.</p>
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <input required placeholder="Full Name" value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm" data-testid="tradein-contact-name" />
                <input required type="email" placeholder="Email Address" value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm" data-testid="tradein-contact-email" />
                <input required placeholder="Phone Number" value={contactForm.phone} onChange={e => setContactForm(p => ({ ...p, phone: e.target.value }))}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm" data-testid="tradein-contact-phone" />
                <button type="submit" disabled={submitting}
                  className="w-full bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-60 text-white font-bold py-4 rounded-sm transition-all flex items-center justify-center gap-2"
                  data-testid="tradein-contact-submit">
                  {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Confirm My Trade-In Value <ArrowRight size={18} /></>}
                </button>
              </form>
              <button onClick={() => setStep(1)} className="w-full mt-3 text-white/40 hover:text-white text-sm py-2 transition-colors" data-testid="recalculate-btn">
                Recalculate with different details
              </button>
            </div>
          </motion.div>
        )}

        {submitted && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-[#141414] border border-emerald-500/30 rounded-sm p-10 text-center" data-testid="tradein-success">
            <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-emerald-400" />
            </div>
            <h3 className="text-white font-black text-2xl font-heading mb-2">You're All Set!</h3>
            <p className="text-white/60 mb-6">Our team will contact you within 2 hours to finalize your trade-in value and next steps.</p>
            <Link to="/inventory" className="inline-flex items-center gap-2 bg-[#C9A84C] text-white font-bold px-6 py-3 rounded-sm">
              Shop Your Next Vehicle <ArrowRight size={15} />
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
