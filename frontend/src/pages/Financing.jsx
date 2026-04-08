import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import axios from "axios";
import { Calculator, CheckCircle, ArrowRight, DollarSign, TrendingDown } from "lucide-react";
import { buildLeadPayload } from "../lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function useSlider(initial, min, max) {
  const [val, setVal] = useState(initial);
  const pct = Math.round(((val - min) / (max - min)) * 100);
  return [val, setVal, pct];
}

export default function Financing() {
  const [price, setPrice, pricePct] = useSlider(45000, 5000, 200000);
  const [down, setDown, downPct] = useSlider(5000, 0, 60000);
  const [rate, setRate, ratePct] = useSlider(7.99, 2.99, 24.99);
  const [term, setTerm] = useState(60);
  const [form, setForm] = useState({ name: "", email: "", phone: "", vehicle_interest: "", employment: "", annual_income: "", down_payment: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { document.title = "Auto Financing Edmonton | Get Pre-Approved | BuyCar Edmonton"; }, []);

  const principal = Math.max(0, price - down);
  const monthly = useCallback(() => {
    if (principal <= 0) return 0;
    const r = rate / 100 / 12;
    if (r === 0) return principal / term;
    return principal * (r * Math.pow(1 + r, term)) / (Math.pow(1 + r, term) - 1);
  }, [principal, rate, term]);

  const mo = monthly();
  const totalInterest = mo * term - principal;
  const totalCost = mo * term + down;

  const TERMS = [24, 36, 48, 60, 72, 84];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await axios.post(`${API}/leads`, buildLeadPayload({
        name: form.name, email: form.email, phone: form.phone,
        inquiry_type: "financing",
        message: `Vehicle: ${form.vehicle_interest}. Income: $${form.annual_income}. Down: $${form.down_payment}. Employment: ${form.employment}`,
        source: "financing_page",
      }));
      setSubmitted(true);
    } catch { setError("Submission failed. Please try again."); }
    finally { setSubmitting(false); }
  };

  const fmt = (v) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v);
  const fmtFull = (v) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", minimumFractionDigits: 2 }).format(v);

  const principalPct = principal > 0 ? Math.round((principal / (principal + totalInterest)) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24" data-testid="financing-page">
      <div className="bg-[#111111] border-b border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Financing</p>
            <h1 className="text-4xl font-black font-heading text-white mb-3">Smart Auto Financing</h1>
            <p className="text-white/50 max-w-xl">Calculate your payments instantly. All credit types welcome. Same-day approvals.</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* ─── Calculator ─────────────────────────────────────── */}
        <div data-testid="financing-calculator">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#C9A84C]/10 rounded-sm flex items-center justify-center">
              <Calculator size={20} className="text-[#C9A84C]" />
            </div>
            <h2 className="text-xl font-black font-heading text-white">Payment Calculator</h2>
          </div>

          <div className="bg-[#111111] border border-white/10 rounded-sm p-6 space-y-6">
            {/* Vehicle Price */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-white/50 text-xs uppercase tracking-widest">Vehicle Price</label>
                <span className="text-white font-bold text-lg font-heading">{fmt(price)}</span>
              </div>
              <input type="range" min={5000} max={200000} step={500} value={price}
                onChange={e => { setPrice(+e.target.value); if (down > +e.target.value * 0.5) setDown(Math.round(+e.target.value * 0.3)); }}
                style={{ "--value": `${pricePct}%` }}
                className="w-full" data-testid="calc-price" />
              <div className="flex justify-between text-white/25 text-xs mt-1">
                <span>$5K</span><span>$200K</span>
              </div>
            </div>

            {/* Down Payment */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-white/50 text-xs uppercase tracking-widest">Down Payment</label>
                <span className="text-white font-bold text-lg font-heading">{fmt(down)} <span className="text-white/30 text-sm font-normal">({Math.round((down/price)*100)}%)</span></span>
              </div>
              <input type="range" min={0} max={Math.round(price * 0.6)} step={500} value={down}
                onChange={e => setDown(+e.target.value)}
                style={{ "--value": `${downPct}%` }}
                className="w-full" data-testid="calc-down" />
              <div className="flex justify-between text-white/25 text-xs mt-1">
                <span>$0</span><span>{fmt(Math.round(price * 0.6))}</span>
              </div>
            </div>

            {/* Interest Rate */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-white/50 text-xs uppercase tracking-widest">Interest Rate</label>
                <span className="text-white font-bold text-lg font-heading">{rate.toFixed(2)}%</span>
              </div>
              <input type="range" min={2.99} max={24.99} step={0.1} value={rate}
                onChange={e => setRate(+e.target.value)}
                style={{ "--value": `${ratePct}%` }}
                className="w-full" data-testid="calc-rate" />
              <div className="flex justify-between text-white/25 text-xs mt-1">
                <span>2.99%</span><span>24.99%</span>
              </div>
            </div>

            {/* Loan Term */}
            <div>
              <label className="text-white/50 text-xs uppercase tracking-widest block mb-3">Loan Term</label>
              <div className="grid grid-cols-6 gap-2">
                {TERMS.map(t => (
                  <button key={t} onClick={() => setTerm(t)}
                    className={`py-2 text-xs font-bold rounded-sm border transition-all ${term === t ? "bg-[#C9A84C] border-[#C9A84C] text-black" : "border-white/10 text-white/50 hover:border-[#C9A84C]/40 hover:text-white"}`}
                    data-testid={`term-${t}`}>
                    {t}mo
                  </button>
                ))}
              </div>
            </div>

            {/* Result */}
            <motion.div
              key={`${price}-${down}-${rate}-${term}`}
              initial={{ scale: 0.97, opacity: 0.8 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="bg-[#0A0A0A] border border-[#C9A84C]/20 rounded-sm p-5"
            >
              <p className="text-white/40 text-xs text-center uppercase tracking-widest mb-1">Monthly Payment</p>
              <p className="text-[#C9A84C] font-black text-5xl font-heading text-center mb-1" data-testid="monthly-payment">{fmtFull(mo)}</p>
              <p className="text-white/25 text-xs text-center">for {term} months</p>

              {/* Breakdown bar */}
              <div className="mt-5 mb-3">
                <div className="flex rounded-full overflow-hidden h-2.5">
                  <div className="bg-[#C9A84C] transition-all duration-500" style={{ width: `${principalPct}%` }} />
                  <div className="bg-white/20 flex-1" />
                </div>
                <div className="flex justify-between text-xs mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-[#C9A84C] rounded-full" />
                    <span className="text-white/50">Principal <span className="text-white font-semibold">{fmt(principal)}</span></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-white/20 rounded-full" />
                    <span className="text-white/50">Interest <span className="text-white font-semibold">{fmt(Math.max(0, totalInterest))}</span></span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 flex justify-between text-sm">
                <span className="text-white/40">Total Cost</span>
                <span className="text-white font-semibold">{fmt(totalCost)}</span>
              </div>
            </motion.div>

            {/* Term comparison mini-table */}
            <div>
              <p className="text-white/30 text-xs uppercase tracking-widest mb-3">Quick Comparison</p>
              <div className="grid grid-cols-3 gap-2">
                {[36, 60, 84].map(t => {
                  const r = rate / 100 / 12;
                  const p = price - down;
                  const m = p > 0 ? (r === 0 ? p/t : p * (r * Math.pow(1+r,t)) / (Math.pow(1+r,t)-1)) : 0;
                  return (
                    <button key={t} onClick={() => setTerm(t)}
                      className={`p-3 border rounded-sm text-center transition-all cursor-pointer ${t === term ? "border-[#C9A84C]/40 bg-[#C9A84C]/5" : "border-white/8 hover:border-[#C9A84C]/20"}`}>
                      <p className="text-white/30 text-xs">{t} mo</p>
                      <p className="text-white font-bold text-sm">{fmt(m)}</p>
                      <p className="text-white/25 text-xs">/ month</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {["All Credit Types Welcome","Same-Day Approval","No Hidden Fees","Flexible Terms"].map(t => (
              <div key={t} className="flex items-center gap-2 text-sm text-white/50 bg-[#111111] border border-white/8 rounded-sm px-3 py-2.5">
                <CheckCircle size={12} className="text-emerald-400 shrink-0" /> {t}
              </div>
            ))}
          </div>
        </div>

        {/* ─── Pre-Approval Form ─────────────────────────────── */}
        <div data-testid="pre-approval-form">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#C9A84C]/10 rounded-sm flex items-center justify-center">
              <DollarSign size={20} className="text-[#C9A84C]" />
            </div>
            <h2 className="text-xl font-black font-heading text-white">Get Pre-Approved</h2>
          </div>

          {submitted ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-[#111111] border border-emerald-500/20 rounded-sm p-10 text-center" data-testid="financing-success">
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-emerald-400" />
              </div>
              <h3 className="text-white font-black text-2xl font-heading mb-2">Application Received!</h3>
              <p className="text-white/50 mb-6">Our finance team will contact you within 2 hours.</p>
              <Link to="/inventory" className="inline-flex items-center gap-2 bg-[#C9A84C] text-black font-bold px-6 py-3 rounded-sm hover:bg-[#A88930] transition-colors">
                Browse Inventory <ArrowRight size={15} />
              </Link>
            </motion.div>
          ) : (
            <div className="bg-[#111111] border border-white/10 rounded-sm p-6">
              {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-sm mb-4">{error}</div>}
              <form onSubmit={handleSubmit} className="space-y-3">
                {[
                  { key: "name", ph: "Full Name", type: "text", req: true },
                  { key: "email", ph: "Email Address", type: "email", req: true },
                  { key: "phone", ph: "Phone Number", type: "text", req: true },
                  { key: "vehicle_interest", ph: "Vehicle You're Interested In (optional)", type: "text", req: false },
                  { key: "annual_income", ph: "Annual Household Income", type: "text", req: false },
                  { key: "down_payment", ph: "Down Payment Available", type: "text", req: false },
                ].map(({ key, ph, type, req }) => (
                  <input key={key} type={type} required={req} placeholder={ph}
                    value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    className="w-full bg-[#181818] border border-white/8 text-white placeholder-white/25 px-4 py-3 rounded-sm text-sm"
                    data-testid={`preapproval-${key}`} />
                ))}
                <select value={form.employment} onChange={e => setForm(p => ({ ...p, employment: e.target.value }))}
                  className="w-full bg-[#181818] border border-white/8 text-white px-4 py-3 rounded-sm text-sm appearance-none"
                  data-testid="preapproval-employment">
                  <option value="" className="bg-[#181818]">Employment Status</option>
                  {["Full-Time Employed","Part-Time Employed","Self-Employed","Retired","Other"].map(o => (
                    <option key={o} value={o.toLowerCase().replace(/\s/g,"_")} className="bg-[#181818]">{o}</option>
                  ))}
                </select>
                <button type="submit" disabled={submitting}
                  className="w-full bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-50 text-black font-bold py-4 rounded-sm transition-all flex items-center justify-center gap-2 text-base"
                  data-testid="preapproval-submit">
                  {submitting ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <>Apply for Financing <ArrowRight size={18} /></>}
                </button>
                <p className="text-white/25 text-xs text-center">100% secure. Soft credit check only — won't affect your score.</p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
