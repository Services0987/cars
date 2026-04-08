import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Shield, Star, Clock, Users, Award, CheckCircle, Phone, ArrowRight } from "lucide-react";

const TEAM = [
  { name: "Mike Johnson", role: "Sales Director", img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop" },
  { name: "Sarah Chen", role: "Finance Manager", img: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=200&h=200&fit=crop" },
  { name: "David Park", role: "Inventory Specialist", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop" },
];

const VALUES = [
  { icon: Shield, title: "Transparency First", desc: "No hidden fees. No pressure tactics. Just honest deals that work for you." },
  { icon: Star, title: "Quality Guaranteed", desc: "Every vehicle passes our 120-point inspection before it hits our lot." },
  { icon: Clock, title: "Your Time Matters", desc: "Fast approvals, same-day financing, and streamlined paperwork." },
  { icon: Users, title: "Community Rooted", desc: "Proudly serving Edmonton and Alberta families since 2009." },
];

export default function About() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24" data-testid="about-page">
      {/* Hero */}
      <div className="relative bg-[#141414] border-b border-white/10 overflow-hidden py-20">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.unsplash.com/photo-1592049670476-a2cfd1a8f2ae?w=1920&q=80" alt="bg" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">About Us</p>
            <h1 className="text-4xl md:text-5xl font-black font-heading text-white mb-4">Edmonton's Trusted<br />Auto Dealer Since 2009</h1>
            <p className="text-white/60 max-w-xl text-lg leading-relaxed">
              BuyCar Edmonton was built on one simple belief: buying a car should be exciting, not stressful. We're not a franchise — we're your neighbours.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16" data-testid="about-stats">
          {[
            { value: "500+", label: "Happy Customers" },
            { value: "15+", label: "Years in Edmonton" },
            { value: "4.9/5", label: "Customer Rating" },
            { value: "100%", label: "AMVIC Compliant" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="bg-[#141414] border border-white/10 rounded-sm p-6 text-center">
              <p className="text-[#C9A84C] font-black text-3xl font-heading mb-1">{s.value}</p>
              <p className="text-white/50 text-sm">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Story */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-16">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">Our Story</p>
            <h2 className="text-3xl font-black font-heading text-white mb-4">Born in Edmonton. Built for Albertans.</h2>
            <div className="space-y-4 text-white/60 text-sm leading-relaxed">
              <p>BuyCar Edmonton started in 2009 with one goal: to bring fairness and transparency to car buying in Alberta. We saw too many people leaving dealerships feeling confused, pressured, or taken advantage of — and we knew there was a better way.</p>
              <p>Today, we're one of Edmonton's most trusted independent dealers. Whether you're a first-time buyer, a family upgrading to a bigger SUV, or a professional looking for a work truck, we have the vehicle and the expertise to match your needs.</p>
              <p>We carry new vehicles, quality used cars, trucks, SUVs, and electric vehicles — all backed by our transparent pricing promise and Alberta's consumer protection laws.</p>
            </div>
            <Link to="/inventory" className="inline-flex items-center gap-2 bg-[#C9A84C] text-white font-bold px-6 py-3 rounded-sm mt-6 hover:bg-[#A88930] transition-colors" data-testid="about-browse-btn">
              Browse Our Inventory <ArrowRight size={16} />
            </Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <img
              src="https://images.unsplash.com/photo-1617336422396-e1dfc4210ec5?w=800&q=80"
              alt="Edmonton skyline"
              className="w-full h-80 object-cover rounded-sm border border-white/10"
            />
          </motion.div>
        </div>

        {/* Values */}
        <div className="mb-16" data-testid="about-values">
          <div className="text-center mb-10">
            <p className="text-[#C9A84C] text-xs font-semibold uppercase tracking-[0.3em] mb-3">What We Stand For</p>
            <h2 className="text-3xl font-black font-heading text-white">Our Core Values</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v, i) => (
              <motion.div key={v.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="bg-[#141414] border border-white/10 rounded-sm p-6 hover:border-[#C9A84C]/30 transition-colors">
                <div className="w-12 h-12 bg-[#C9A84C]/10 rounded-sm flex items-center justify-center mb-4">
                  <v.icon size={22} className="text-[#C9A84C]" />
                </div>
                <h3 className="text-white font-bold font-heading mb-2">{v.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Certifications */}
        <div className="bg-[#141414] border border-white/10 rounded-sm p-8 mb-16" data-testid="certifications">
          <h3 className="text-white font-black font-heading text-xl mb-6">Licensed & Certified</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: Award, title: "AMVIC Licensed", desc: "Alberta Motor Vehicle Industry Council licensed dealer. You're protected." },
              { icon: Shield, title: "BBB Accredited", desc: "Better Business Bureau accredited with an A+ rating." },
              { icon: CheckCircle, title: "PPSA Compliance", desc: "All vehicle lien searches completed before every sale." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-3">
                <Icon size={18} className="text-[#C9A84C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-semibold text-sm mb-1">{title}</p>
                  <p className="text-white/50 text-xs leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <h2 className="text-3xl font-black font-heading text-white mb-4">Ready to Find Your Vehicle?</h2>
          <p className="text-white/50 mb-8">Browse our inventory or reach out — our team is happy to help.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/inventory" className="bg-[#C9A84C] text-white font-bold px-8 py-4 rounded-sm hover:bg-[#A88930] transition-colors" data-testid="about-cta-inventory">Browse Inventory</Link>
            <a href="tel:7804628300" className="flex items-center justify-center gap-2 border border-white/20 text-white font-semibold px-8 py-4 rounded-sm hover:border-white/40 transition-colors" data-testid="about-cta-call">
              <Phone size={16} /> Call (780) 462-8300
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
