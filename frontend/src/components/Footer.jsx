import React from "react";
import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Instagram, Facebook, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#0A0A0A] border-t border-white/10 pt-16 pb-8" data-testid="footer">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-[#C9A84C] rounded-sm flex items-center justify-center">
                <span className="text-white font-black text-sm">BC</span>
              </div>
              <div>
                <span className="text-white font-black text-lg font-heading block leading-none">BuyCar</span>
                <span className="text-[#C9A84C] text-xs tracking-widest uppercase">Edmonton</span>
              </div>
            </div>
            <p className="text-white/50 text-sm leading-relaxed mb-6">
              Edmonton's trusted auto dealer. New, used, trucks, SUVs, and electric vehicles — all in one place.
            </p>
            <div className="flex gap-3">
              {[
                { icon: Facebook, href: "#", label: "Facebook" },
                { icon: Instagram, href: "#", label: "Instagram" },
                { icon: Twitter, href: "#", label: "Twitter" },
              ].map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  data-testid={`footer-social-${label.toLowerCase()}`}
                  className="w-9 h-9 border border-white/10 rounded-sm flex items-center justify-center text-white/50 hover:text-[#C9A84C] hover:border-[#C9A84C]/30 transition-colors"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Inventory */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-widest mb-5">Inventory</h4>
            <ul className="space-y-3">
              {["New Vehicles", "Used Vehicles", "Trucks & Pickups", "SUVs & Crossovers", "Electric Vehicles", "Certified Pre-Owned"].map((item) => (
                <li key={item}>
                  <Link
                    to="/inventory"
                    className="text-white/50 hover:text-white text-sm transition-colors"
                    data-testid={`footer-inv-${item.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-widest mb-5">Services</h4>
            <ul className="space-y-3">
              {[
                { label: "Financing & Loans", href: "/financing" },
                { label: "Trade-In Estimate", href: "/trade-in" },
                { label: "Get a Quote", href: "/contact" },
                { label: "Book Test Drive", href: "/contact" },
                { label: "About BuyCar", href: "/about" },
                { label: "Contact Us", href: "/contact" },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link
                    to={href}
                    className="text-white/50 hover:text-white text-sm transition-colors"
                    data-testid={`footer-svc-${label.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-widest mb-5">Contact</h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin size={15} className="text-[#C9A84C] mt-0.5 shrink-0" />
                <span className="text-white/50 text-sm">Edmonton, Alberta, Canada</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={15} className="text-[#C9A84C] shrink-0" />
                <a href="tel:7804628300" className="text-white/50 hover:text-white text-sm transition-colors" data-testid="footer-phone">
                  (780) 462-8300
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={15} className="text-[#C9A84C] shrink-0" />
                <a href="mailto:info@buycar.ca" className="text-white/50 hover:text-white text-sm transition-colors" data-testid="footer-email">
                  info@buycar.ca
                </a>
              </li>
            </ul>
            <div className="mt-6 p-4 border border-white/10 rounded-sm bg-white/5">
              <p className="text-white text-xs font-semibold mb-1">Hours of Operation</p>
              <p className="text-white/50 text-xs">Mon–Fri: 8:30am – 8:00pm</p>
              <p className="text-white/50 text-xs">Sat: 9:00am – 6:00pm</p>
              <p className="text-white/50 text-xs">Sun: 11:00am – 5:00pm</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-xs">
            © {new Date().getFullYear()} BuyCar Edmonton. All rights reserved. | AMVIC Licensed Dealer
          </p>
          <div className="flex gap-6">
            {["Privacy Policy", "Terms of Service", "Cookie Policy"].map((item) => (
              <Link key={item} to="/about" className="text-white/30 hover:text-white/60 text-xs transition-colors">
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
