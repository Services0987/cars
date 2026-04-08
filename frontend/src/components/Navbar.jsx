import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Phone, ChevronDown } from "lucide-react";

const LINKS = [
  { label: "Inventory", href: "/inventory" },
  { label: "Financing", href: "/financing" },
  { label: "Trade-In", href: "/trade-in" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [location]);

  return (
    <>
      <motion.nav
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? "glass py-3 shadow-xl" : "bg-transparent py-5"
        }`}
        data-testid="navbar"
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#C9A84C] rounded-sm flex items-center justify-center">
                <span className="text-white font-black text-sm font-heading">BC</span>
              </div>
              <div>
                <span className="text-white font-black text-lg font-heading leading-none block">BuyCar</span>
                <span className="text-[#C9A84C] text-xs font-semibold tracking-widest uppercase leading-none">Edmonton</span>
              </div>
            </div>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-8">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                data-testid={`nav-${link.label.toLowerCase()}`}
                className={`text-sm font-medium transition-colors duration-200 hover:text-[#C9A84C] line-animate pb-1 ${
                  location.pathname === link.href ? "text-[#C9A84C]" : "text-white/80"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-4">
            <a
              href="tel:7804628300"
              data-testid="nav-phone"
              className="flex items-center gap-2 text-white/70 hover:text-white text-sm transition-colors"
            >
              <Phone size={14} />
              <span>(780) 462-8300</span>
            </a>
            <Link
              to="/inventory"
              data-testid="nav-cta"
              className="bg-[#C9A84C] hover:bg-[#A88930] text-white text-sm font-semibold px-5 py-2.5 rounded-sm transition-all duration-200 hover:shadow-lg hover:shadow-amber-900/20"
            >
              Browse Inventory
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden text-white p-2"
            onClick={() => setMobileOpen(!mobileOpen)}
            data-testid="mobile-menu-btn"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed top-0 left-0 right-0 bottom-0 z-40 bg-[#0A0A0A] pt-20 px-6"
            data-testid="mobile-menu"
          >
            <div className="flex flex-col gap-1 mt-4">
              {LINKS.map((link, i) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Link
                    to={link.href}
                    className={`block py-4 text-2xl font-bold font-heading border-b border-white/10 transition-colors ${
                      location.pathname === link.href ? "text-[#C9A84C]" : "text-white"
                    }`}
                    data-testid={`mobile-nav-${link.label.toLowerCase()}`}
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-8 flex flex-col gap-3"
              >
                <a
                  href="tel:7804628300"
                  className="flex items-center gap-3 text-white/70 text-lg"
                >
                  <Phone size={18} className="text-[#C9A84C]" />
                  (780) 462-8300
                </a>
                <Link
                  to="/inventory"
                  className="bg-[#C9A84C] text-white text-center py-4 font-bold rounded-sm mt-2"
                >
                  Browse Inventory
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
