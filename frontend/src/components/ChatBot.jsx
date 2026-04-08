import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { MessageCircle, X, Send, Bot } from "lucide-react";
import { buildLeadPayload } from "../lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FLOWS = {
  greeting: {
    bot: "Hi there! 👋 Welcome to BuyCar Edmonton. I'm your virtual assistant. How can I help you today?",
    options: [
      { label: "Buy a Vehicle", next: "buy_type" },
      { label: "Trade-In / Sell", next: "tradein" },
      { label: "Get Financing", next: "financing" },
      { label: "Book Test Drive", next: "testdrive" },
      { label: "Just Browsing", next: "browse" },
    ],
  },
  buy_type: {
    bot: "Great! What type of vehicle are you looking for?",
    options: [
      { label: "SUV / Crossover", next: "budget", meta: "SUV" },
      { label: "Truck / Pickup", next: "budget", meta: "Truck" },
      { label: "Sedan / Car", next: "budget", meta: "Sedan" },
      { label: "Electric Vehicle", next: "budget", meta: "Electric" },
      { label: "Not Sure Yet", next: "budget", meta: "any vehicle" },
    ],
  },
  budget: {
    bot: "What's your budget range?",
    options: [
      { label: "Under $25,000", next: "condition", meta: "under $25K" },
      { label: "$25,000 – $50,000", next: "condition", meta: "$25K–$50K" },
      { label: "$50,000 – $75,000", next: "condition", meta: "$50K–$75K" },
      { label: "$75,000+", next: "condition", meta: "$75K+" },
      { label: "I'm Flexible", next: "condition", meta: "flexible budget" },
    ],
  },
  condition: {
    bot: "New or pre-owned?",
    options: [
      { label: "New Vehicles", next: "get_name", meta: "new" },
      { label: "Used / Pre-Owned", next: "get_name", meta: "used" },
      { label: "Either Works", next: "get_name", meta: "new or used" },
    ],
  },
  tradein: {
    bot: "I can help you with a trade-in estimate! What's the make of your vehicle?",
    options: [
      { label: "Ford", next: "tradein_year", meta: "Ford" },
      { label: "Toyota", next: "tradein_year", meta: "Toyota" },
      { label: "Honda", next: "tradein_year", meta: "Honda" },
      { label: "Chevrolet", next: "tradein_year", meta: "Chevrolet" },
      { label: "Other Make", next: "tradein_year", meta: "Other" },
    ],
  },
  tradein_year: {
    bot: "Roughly what year is your vehicle?",
    options: [
      { label: "2020 or newer", next: "get_name", meta: "2020+" },
      { label: "2015 – 2019", next: "get_name", meta: "2015-2019" },
      { label: "2010 – 2014", next: "get_name", meta: "2010-2014" },
      { label: "Before 2010", next: "get_name", meta: "pre-2010" },
    ],
  },
  financing: {
    bot: "We work with all credit types — including bad credit. What best describes your situation?",
    options: [
      { label: "Good Credit (680+)", next: "get_name", meta: "good credit" },
      { label: "Fair Credit", next: "get_name", meta: "fair credit" },
      { label: "Bad / No Credit", next: "get_name", meta: "bad/no credit" },
      { label: "First-Time Buyer", next: "get_name", meta: "first-time buyer" },
    ],
  },
  testdrive: {
    bot: "Awesome! Let's schedule a test drive. Which type of vehicle are you interested in?",
    options: [
      { label: "SUV / Truck", next: "get_name", meta: "SUV/Truck test drive" },
      { label: "Car / Sedan", next: "get_name", meta: "Sedan test drive" },
      { label: "Electric Vehicle", next: "get_name", meta: "EV test drive" },
      { label: "Specific Vehicle", next: "get_name", meta: "specific vehicle test drive" },
    ],
  },
  browse: {
    bot: "No problem! Feel free to browse our inventory. Can I help you narrow it down?",
    options: [
      { label: "Show me Trucks", href: "/inventory?body_type=Truck" },
      { label: "Show me SUVs", href: "/inventory?body_type=SUV" },
      { label: "Show me Deals", href: "/inventory" },
      { label: "Start Over", next: "greeting" },
    ],
  },
  get_name: {
    bot: null,
    input: "name",
    prompt: "What's your first name?",
  },
  get_phone: {
    bot: null,
    input: "phone",
    prompt: "What's the best phone number to reach you?",
  },
  get_email: {
    bot: null,
    input: "email",
    prompt: "And your email address? (optional — press Enter to skip)",
    optional: true,
  },
};

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [step, setStep] = useState("greeting");
  const [inputVal, setInputVal] = useState("");
  const [userData, setUserData] = useState({ name: "", phone: "", email: "", intent: "", type: "", budget: "", condition: "" });
  const [leadSaved, setLeadSaved] = useState(false);
  const [unread, setUnread] = useState(1);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      startFlow("greeting");
    }
    if (open) setUnread(0);
  }, [open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addMsg = (text, sender = "bot") => {
    setMessages((prev) => [...prev, { text, sender, id: Date.now() + Math.random() }]);
  };

  const startFlow = (flowKey) => {
    setStep(flowKey);
    const flow = FLOWS[flowKey];
    if (!flow) return;

    if (flow.bot) {
      setTimeout(() => addMsg(flow.bot, "bot"), 300);
    } else if (flow.prompt) {
      setTimeout(() => addMsg(flow.prompt, "bot"), 300);
    }
  };

  const handleOption = (option) => {
    addMsg(option.label, "user");

    if (option.href) {
      setTimeout(() => {
        addMsg("Opening inventory for you...", "bot");
        setTimeout(() => window.location.href = option.href, 800);
      }, 400);
      return;
    }

    // Store meta data
    const currentFlow = FLOWS[step];
    if (step === "buy_type") setUserData((p) => ({ ...p, type: option.meta, intent: "buy" }));
    else if (step === "budget") setUserData((p) => ({ ...p, budget: option.meta }));
    else if (step === "condition") setUserData((p) => ({ ...p, condition: option.meta }));
    else if (step === "tradein") setUserData((p) => ({ ...p, type: `Trade-In: ${option.meta}`, intent: "trade_in" }));
    else if (step === "tradein_year") setUserData((p) => ({ ...p, budget: `Year: ${option.meta}` }));
    else if (step === "financing") setUserData((p) => ({ ...p, type: `Financing (${option.meta})`, intent: "financing" }));
    else if (step === "testdrive") setUserData((p) => ({ ...p, type: `Test Drive: ${option.meta}`, intent: "test_drive" }));

    setTimeout(() => startFlow(option.next), 400);
  };

  const handleTextInput = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() && !FLOWS[step]?.optional) return;

    const val = inputVal.trim();
    addMsg(val || "(skipped)", "user");
    setInputVal("");

    if (step === "get_name") {
      setUserData((p) => ({ ...p, name: val }));
      setTimeout(() => startFlow("get_phone"), 400);
    } else if (step === "get_phone") {
      setUserData((p) => ({ ...p, phone: val }));
      setTimeout(() => startFlow("get_email"), 400);
    } else if (step === "get_email") {
      const finalUser = { ...userData, email: val };
      setUserData(finalUser);
      await saveLead(finalUser);
    }
  };

  const saveLead = async (data) => {
    if (leadSaved) return;
    try {
      await axios.post(`${API}/leads`, buildLeadPayload({
        name: data.name || "Chat Lead",
        email: data.email || "chat@noemail.com",
        phone: data.phone || "N/A",
        inquiry_type: data.intent || "general",
        message: `Chat lead: ${data.type} | Budget: ${data.budget} | Condition: ${data.condition}`,
        source: "chatbot",
      }));
      setLeadSaved(true);
    } catch (e) {
      console.error("Lead save error:", e);
    }

    setStep("done");
    setTimeout(() => {
      addMsg(
        `Perfect${data.name ? `, ${data.name}` : ""}! 🎉 Our team has your details and will contact you within 2 hours with personalized options. Is there anything else I can help you with?`,
        "bot"
      );
    }, 500);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: "bot",
          isOptions: true,
          options: [
            { label: "Browse Inventory", href: "/inventory" },
            { label: "Calculate Payments", href: "/financing" },
            { label: "Start Over", next: "greeting" },
          ],
        },
      ]);
    }, 1200);
  };

  const currentFlow = FLOWS[step];

  return (
    <>
      {/* Floating Button */}
      <div className="fixed bottom-6 right-6 z-40" data-testid="chatbot-button">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpen(true)}
          className={`relative flex items-center gap-2.5 bg-[#C9A84C] hover:bg-[#A88930] text-white font-semibold px-5 py-3.5 rounded-sm shadow-2xl shadow-amber-900/20 transition-colors ${open ? "hidden" : "flex"}`}
        >
          <MessageCircle size={20} />
          <span className="text-sm">Live Chat</span>
          {unread > 0 && (
            <span className="absolute -top-2 -right-2 bg-white text-[#C9A84C] font-black text-xs w-5 h-5 rounded-full flex items-center justify-center">
              {unread}
            </span>
          )}
        </motion.button>
      </div>

      {/* Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed bottom-6 right-6 z-40 w-[340px] max-h-[520px] bg-[#141414] border border-white/10 rounded-sm shadow-2xl flex flex-col overflow-hidden"
            data-testid="chatbot-window"
          >
            {/* Header */}
            <div className="bg-[#C9A84C] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white/20 rounded-sm flex items-center justify-center">
                  <Bot size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-bold text-sm">BuyCar Assistant</p>
                  <p className="text-white/70 text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block" /> Online now
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/70 hover:text-white transition-colors" data-testid="chatbot-close">
                <X size={18} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {messages.map((msg) => (
                <div key={msg.id} className={`chat-bubble-enter ${msg.sender === "user" ? "flex justify-end" : "flex justify-start"}`}>
                  {msg.isOptions ? (
                    <div className="w-full flex flex-wrap gap-2 justify-start">
                      {msg.options.map((opt) => (
                        <button
                          key={opt.label}
                          onClick={() => opt.href ? (window.location.href = opt.href) : handleOption(opt)}
                          className="text-xs bg-[#C9A84C]/10 border border-[#C9A84C]/30 text-[#C9A84C] hover:bg-[#C9A84C]/20 px-3 py-1.5 rounded-sm transition-colors"
                          data-testid={`chat-option-${opt.label.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className={`max-w-[85%] px-3 py-2 rounded-sm text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[#C9A84C] text-white"
                        : "bg-[#1A1A1A] border border-white/10 text-white/90"
                    }`}>
                      {msg.text}
                    </div>
                  )}
                </div>
              ))}

              {/* Options for current step */}
              {currentFlow?.options && !messages.some(m => m.isOptions) && (
                <div className="flex flex-wrap gap-2 justify-start">
                  {currentFlow.options.map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => handleOption(opt)}
                      className="text-xs bg-[#1A1A1A] border border-white/10 text-white hover:border-[#C9A84C]/40 hover:text-[#C9A84C] px-3 py-1.5 rounded-sm transition-colors"
                      data-testid={`chat-option-${opt.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            {currentFlow?.input && (
              <form onSubmit={handleTextInput} className="border-t border-white/10 p-3 flex gap-2">
                <input
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={currentFlow.optional ? "Optional — press Enter to skip" : "Type your answer..."}
                  autoFocus
                  className="flex-1 bg-[#1A1A1A] border border-white/10 text-white placeholder-white/30 px-3 py-2 rounded-sm text-sm"
                  data-testid="chatbot-input"
                />
                <button type="submit" className="bg-[#C9A84C] text-white px-3 py-2 rounded-sm hover:bg-[#A88930] transition-colors" data-testid="chatbot-send">
                  <Send size={14} />
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
