import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../contexts/AuthContext";
import { Eye, EyeOff, AlertCircle } from "lucide-react";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login, user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate("/admin/dashboard", { replace: true });
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-4">
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1761169331343-df176a83c8a9?w=1920&q=80"
          alt="background"
          className="w-full h-full object-cover opacity-10"
        />
        <div className="absolute inset-0 bg-[#0A0A0A]/90" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
        data-testid="admin-login-form"
      >
        {/* Logo */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 bg-[#C9A84C] rounded-sm flex items-center justify-center">
              <span className="text-white font-black font-heading">BC</span>
            </div>
            <div className="text-left">
              <span className="text-white font-black text-xl font-heading block leading-none">BuyCar</span>
              <span className="text-[#C9A84C] text-xs tracking-widest uppercase">Edmonton</span>
            </div>
          </Link>
          <h1 className="text-white font-black text-2xl font-heading mt-6">Admin Portal</h1>
          <p className="text-white/50 text-sm mt-1">Sign in to manage your dealership</p>
        </div>

        {/* Form */}
        <div className="bg-[#141414] border border-white/10 rounded-sm p-8">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-sm mb-6"
              data-testid="login-error"
            >
              <AlertCircle size={15} />
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-white/60 text-xs uppercase tracking-widest block mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="admin@buycar.ca"
                className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/20 px-4 py-3 rounded-sm text-sm"
                data-testid="admin-email-input"
              />
            </div>
            <div>
              <label className="text-white/60 text-xs uppercase tracking-widest block mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder-white/20 px-4 py-3 pr-12 rounded-sm text-sm"
                  data-testid="admin-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                  data-testid="toggle-password-btn"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-50 text-white font-bold py-3.5 rounded-sm transition-all duration-200 flex items-center justify-center gap-2"
              data-testid="admin-login-btn"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </>
              ) : "Sign In"}
            </button>
          </form>
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          <Link to="/" className="hover:text-white/60 transition-colors">← Back to BuyCar Edmonton</Link>
        </p>
      </motion.div>
    </div>
  );
}
