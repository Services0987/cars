import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { X } from "lucide-react";
import { buildLeadPayload } from "../lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ExitIntentPopup() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const alreadyShown = sessionStorage.getItem("exitPopupShown");
    if (alreadyShown) return;

    const handleMouseLeave = (e) => {
      if (e.clientY < 10 && !dismissed) {
        setShow(true);
        sessionStorage.setItem("exitPopupShown", "1");
      }
    };

    // Also show after 60 seconds on the page
    const timer = setTimeout(() => {
      if (!dismissed && !sessionStorage.getItem("exitPopupShown")) {
        setShow(true);
        sessionStorage.setItem("exitPopupShown", "1");
      }
    }, 60000);

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
      clearTimeout(timer);
    };
  }, [dismissed]);

  const handleDismiss = () => {
    setShow(false);
    setDismissed(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/leads`, buildLeadPayload({
        name: form.name,
        email: form.email,
        phone: form.phone,
        inquiry_type: "general",
        message: "Exit-intent popup lead",
        source: "exit_intent_popup",
      }));
      setSubmitted(true);
    } catch (e) {
      console.error(e);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/70 backdrop-blur-sm"
          data-testid="exit-intent-popup"
          onClick={(e) => e.target === e.currentTarget && handleDismiss()}
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 30 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative bg-[#141414] border border-white/10 rounded-sm max-w-md w-full overflow-hidden"
          >
            {/* Red top bar */}
            <div className="h-1 bg-gradient-to-r from-[#C9A84C] to-[#FF6B00]" />

            <div className="p-8">
              <button
                onClick={handleDismiss}
                className="absolute top-4 right-4 text-white/30 hover:text-white transition-colors"
                data-testid="exit-popup-close"
              >
                <X size={18} />
              </button>

              {submitted ? (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4" data-testid="exit-popup-success">
                  <div className="text-4xl mb-4">🎉</div>
                  <h3 className="text-white font-black text-2xl font-heading mb-2">We'll Be In Touch!</h3>
                  <p className="text-white/60 text-sm mb-4">Our team will contact you with our best deal within 2 hours.</p>
                  <button onClick={handleDismiss} className="bg-[#C9A84C] text-white font-bold px-6 py-3 rounded-sm" data-testid="exit-popup-ok-btn">
                    Got It!
                  </button>
                </motion.div>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <div className="inline-block bg-[#C9A84C]/10 text-[#C9A84C] text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-sm mb-3">
                      Special Offer
                    </div>
                    <h3 className="text-white font-black text-2xl font-heading mb-2">Wait! Get Our Best Price</h3>
                    <p className="text-white/60 text-sm">
                      Leave your details and we'll send you our <strong className="text-white">exclusive deals</strong> on vehicles matching your needs — before they're gone.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3">
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Your Name"
                      className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm"
                      data-testid="exit-popup-name"
                    />
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="Phone Number"
                      className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm"
                      data-testid="exit-popup-phone"
                    />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="Email (optional)"
                      className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm"
                      data-testid="exit-popup-email"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#C9A84C] hover:bg-[#A88930] text-white font-bold py-3.5 rounded-sm transition-all flex items-center justify-center gap-2"
                      data-testid="exit-popup-submit"
                    >
                      {submitting ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : "Send Me The Best Deals"}
                    </button>
                  </form>

                  <button
                    onClick={handleDismiss}
                    className="w-full text-center text-white/25 hover:text-white/50 text-xs mt-3 py-1 transition-colors"
                    data-testid="exit-popup-no-thanks"
                  >
                    No thanks, I'll pay full price
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
