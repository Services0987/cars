import React, { useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Clock, Send, CheckCircle } from "lucide-react";
import { buildLeadPayload } from "../lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await axios.post(`${API}/contact`, buildLeadPayload(form));
      setSubmitted(true);
    } catch (e) {
      setError("Failed to send message. Please try calling us directly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24" data-testid="contact-page">
      <div className="bg-[#141414] border-b border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Contact</p>
            <h1 className="text-4xl font-black font-heading text-white mb-3">Let's Talk</h1>
            <p className="text-white/50">Ready to find your next vehicle? Our team is here to help. No pressure, just honest advice.</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Info */}
        <div className="space-y-6">
          {[
            { icon: Phone, label: "Call Us", value: "(780) 462-8300", sub: "Mon–Fri 8:30am–8pm", href: "tel:7804628300" },
            { icon: Mail, label: "Email Us", value: "info@buycar.ca", sub: "Reply within 2 hours", href: "mailto:info@buycar.ca" },
            { icon: MapPin, label: "Visit Us", value: "Edmonton, Alberta", sub: "By appointment" },
          ].map(({ icon: Icon, label, value, sub, href }) => (
            <div key={label} className="bg-[#141414] border border-white/10 rounded-sm p-5 flex items-start gap-4" data-testid={`contact-info-${label.toLowerCase().replace(/\s+/g, "-")}`}>
              <div className="w-10 h-10 bg-[#C9A84C]/10 rounded-sm flex items-center justify-center shrink-0">
                <Icon size={18} className="text-[#C9A84C]" />
              </div>
              <div>
                <p className="text-white/40 text-xs uppercase tracking-widest mb-1">{label}</p>
                {href ? (
                  <a href={href} className="text-white font-semibold hover:text-[#C9A84C] transition-colors">{value}</a>
                ) : (
                  <p className="text-white font-semibold">{value}</p>
                )}
                <p className="text-white/30 text-xs mt-0.5">{sub}</p>
              </div>
            </div>
          ))}

          <div className="bg-[#141414] border border-white/10 rounded-sm p-5" data-testid="hours-card">
            <div className="flex items-center gap-3 mb-4">
              <Clock size={16} className="text-[#C9A84C]" />
              <p className="text-white font-semibold text-sm">Hours of Operation</p>
            </div>
            <div className="space-y-2 text-sm">
              {[
                ["Mon – Fri", "8:30am – 8:00pm"],
                ["Saturday", "9:00am – 6:00pm"],
                ["Sunday", "11:00am – 5:00pm"],
              ].map(([day, hours]) => (
                <div key={day} className="flex justify-between">
                  <span className="text-white/50">{day}</span>
                  <span className="text-white">{hours}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-2">
          {submitted ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-[#141414] border border-emerald-500/30 rounded-sm p-12 text-center h-full flex flex-col items-center justify-center"
              data-testid="contact-success">
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4">
                <CheckCircle size={32} className="text-emerald-400" />
              </div>
              <h3 className="text-white font-black text-2xl font-heading mb-2">Message Sent!</h3>
              <p className="text-white/60 mb-6">We'll get back to you within 2 hours. If it's urgent, call us at (780) 462-8300.</p>
              <Link to="/inventory" className="bg-[#C9A84C] text-white font-bold px-6 py-3 rounded-sm hover:bg-[#A88930] transition-colors">
                Browse Inventory
              </Link>
            </motion.div>
          ) : (
            <div className="bg-[#141414] border border-white/10 rounded-sm p-8" data-testid="contact-form">
              <h2 className="text-xl font-black font-heading text-white mb-6">Send Us a Message</h2>
              {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-sm mb-4">{error}</div>}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Full Name" className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm" data-testid="contact-name" />
                  <input required type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    placeholder="Email Address" className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm" data-testid="contact-email" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="Phone Number" className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm" data-testid="contact-phone" />
                  <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                    className="w-full bg-[#1A1A1A] border border-white/10 text-white px-4 py-3 rounded-sm text-sm appearance-none" data-testid="contact-subject">
                    <option value="" className="bg-[#1A1A1A]">Select Subject</option>
                    <option value="vehicle_inquiry" className="bg-[#1A1A1A]">Vehicle Inquiry</option>
                    <option value="test_drive" className="bg-[#1A1A1A]">Book Test Drive</option>
                    <option value="financing" className="bg-[#1A1A1A]">Financing Question</option>
                    <option value="trade_in" className="bg-[#1A1A1A]">Trade-In Inquiry</option>
                    <option value="general" className="bg-[#1A1A1A]">General Question</option>
                  </select>
                </div>
                <textarea required value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
                  placeholder="How can we help you today? The more details you give, the better we can assist you." rows={5}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm resize-none" data-testid="contact-message" />
                <button type="submit" disabled={submitting}
                  className="w-full bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-60 text-white font-bold py-4 rounded-sm transition-all flex items-center justify-center gap-2 text-base"
                  data-testid="contact-submit-btn">
                  {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send size={18} /> Send Message</>}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
