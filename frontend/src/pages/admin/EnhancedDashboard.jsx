import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  LayoutDashboard, Car, Users, MessageSquare, Plus, Edit2,
  Trash2, CheckCircle, X, Eye, LogOut, Upload, Download,
  Image, Package, Phone, Mail, AlertCircle, Star, FileSpreadsheet,
  TrendingUp, Target, BarChart3, PieChart, MapPin, Clock,
  Smartphone, Laptop, Tablet, DollarSign, Calendar, Filter,
  Search, ChevronDown, ChevronUp, RefreshCw, Zap, Crown,
  Award, Trophy, TrendingDown, EyeOff, UserCheck, Send
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TABS = [
  { id: "overview",   label: "Overview",   icon: LayoutDashboard },
  { id: "analytics",  label: "Analytics",   icon: BarChart3 },
  { id: "leads",      label: "Leads",      icon: Users },
  { id: "inventory",  label: "Inventory",  icon: Car },
  { id: "messages",   label: "Messages",   icon: MessageSquare },
  { id: "competitors",label: "Competitors",icon: Target },
];

const BODY_TYPES    = ["SUV","Truck","Sedan","Coupe","Hatchback","Minivan","Convertible","Wagon","Van"];
const FUEL_TYPES    = ["Gasoline","Diesel","Hybrid","Electric"];
const TRANSMISSIONS = ["Automatic","Manual","CVT Automatic","Dual Clutch"];
const MAKES = ["Ford","Toyota","Honda","Chevrolet","GMC","Ram","Jeep","Hyundai","Kia","BMW","Mercedes","Tesla","Dodge","Nissan","Volkswagen","Subaru","Mazda","Audi","Lexus","Other"];

const EMPTY = {
  title:"", make:"", model:"", year: new Date().getFullYear(), price:"", original_price:"",
  mileage:"", condition:"used", body_type:"SUV", color:"", transmission:"Automatic",
  fuel_type:"Gasoline", engine:"", description:"", features:"", images:"",
  status:"available", is_featured:false, vin:"", stock_number:"",
};

const LEAD_COLORS = { 
  new:"bg-blue-500/20 text-blue-400", 
  contacted:"bg-yellow-500/20 text-yellow-400", 
  converted:"bg-emerald-500/20 text-emerald-400", 
  closed:"bg-white/8 text-white/30" 
};

const LEAD_TIER_COLORS = { 
  hot: "bg-red-500/20 text-red-300", 
  warm_high: "bg-orange-500/20 text-orange-300",
  warm_low: "bg-amber-500/20 text-amber-300",
  cool: "bg-blue-500/20 text-blue-300",
  cold: "bg-white/10 text-white/45" 
};

const PRIORITY_COLORS = {
  hot: "bg-gradient-to-r from-red-500/20 to-red-600/30 border-l-2 border-red-400",
  warm_high: "bg-gradient-to-r from-orange-500/20 to-orange-600/30 border-l-2 border-orange-400",
  warm_low: "bg-gradient-to-r from-amber-500/20 to-amber-600/30 border-l-2 border-amber-400",
  cool: "bg-gradient-to-r from-blue-500/20 to-blue-600/30 border-l-2 border-blue-400",
  cold: "bg-gradient-to-r from-gray-500/20 to-gray-600/30 border-l-2 border-gray-400"
};

const CSV_COLS = ["title","make","model","year","price","original_price","mileage","condition","body_type","color","transmission","fuel_type","engine","description","features","images","status","is_featured"];

export default function EnhancedDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [analytics, setAnalytics] = useState({});
  const [allVehicles, setAllVehicles] = useState([]);
  const [leads, setLeads] = useState([]);
  const [competitorData, setCompetitorData] = useState([]);
  const [messages, setMessages] = useState([]);
  const [insights, setInsights] = useState({ top_vehicle_views: [], high_intent_sessions: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [searchVehicle, setSearchVehicle] = useState("");
  const [searchLead, setSearchLead] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [expandedLeads, setExpandedLeads] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });
  const fileInputRef = useRef(null);
  const csvInputRef = useRef(null);

  useEffect(() => { fetchAll(); }, [tab]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const requests = {
        overview: [
          axios.get(`${API}/admin/stats`, { withCredentials: true }),
          axios.get(`${API}/vehicles`, { params: { limit: 50, status: "" }, withCredentials: true }),
          axios.get(`${API}/leads`, { withCredentials: true }),
          axios.get(`${API}/admin/insights`, { withCredentials: true }),
        ],
        analytics: [
          axios.get(`${API}/analytics/dashboard`, { withCredentials: true }),
          axios.get(`${API}/analytics/visitors`, { withCredentials: true }),
        ],
        leads: [
          axios.get(`${API}/leads/ai-scored`, { withCredentials: true }),
          axios.get(`${API}/leads/high-priority`, { withCredentials: true }),
        ],
        competitors: [
          axios.get(`${API}/competitors/inventory`, { withCredentials: true }),
          axios.get(`${API}/competitors/analysis`, { withCredentials: true }),
        ],
        inventory: [
          axios.get(`${API}/vehicles`, { params: { limit: 200, status: "" }, withCredentials: true }),
        ],
        messages: [
          axios.get(`${API}/messages`, { withCredentials: true }),
        ]
      };

      const results = await Promise.all(requests[tab] || requests.overview);
      
      switch (tab) {
        case "overview":
          setStats(results[0].data);
          setAllVehicles(results[1].data.vehicles || []);
          setLeads(results[2].data || []);
          setInsights(results[3].data || {});
          break;
        case "analytics":
          setAnalytics(results[0].data);
          break;
        case "leads":
          setLeads(results[0].data);
          break;
        case "competitors":
          setCompetitorData(results[0].data);
          break;
        case "inventory":
          setAllVehicles(results[0].data.vehicles || []);
          break;
        case "messages":
          setMessages(results[0].data);
          break;
      }
    } catch (e) { 
      console.error("Fetch error:", e);
    } finally { 
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
  };

  const handleLogout = async () => { await logout(); navigate("/admin"); };

  const openAdd = () => {
    setEditingVehicle(null);
    setFormData(EMPTY);
    setPreviewImages([]);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (v) => {
    setEditingVehicle(v);
    const imgs = Array.isArray(v.images) ? v.images : [];
    setFormData({
      ...v,
      features: Array.isArray(v.features) ? v.features.join(", ") : "",
      images: ""
    });
    setPreviewImages(imgs);
    setFormError("");
    setShowForm(true);
  };

  const toggleLeadExpand = (leadId) => {
    setExpandedLeads(prev => ({
      ...prev,
      [leadId]: !prev[leadId]
    }));
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc"
    }));
  };

  const sortedLeads = React.useMemo(() => {
    if (!leads.length) return [];
    
    return [...leads].sort((a, b) => {
      const aValue = a[sortConfig.key] || a.ai_score?.ai_score || 0;
      const bValue = b[sortConfig.key] || b.ai_score?.ai_score || 0;
      
      if (sortConfig.direction === "asc") {
        return aValue < bValue ? -1 : 1;
      } else {
        return aValue > bValue ? -1 : 1;
      }
    });
  }, [leads, sortConfig]);

  const filteredLeads = sortedLeads.filter(lead => {
    const matchesSearch = searchLead === "" || 
      lead.name?.toLowerCase().includes(searchLead.toLowerCase()) ||
      lead.email?.toLowerCase().includes(searchLead.toLowerCase()) ||
      lead.vehicle_title?.toLowerCase().includes(searchLead.toLowerCase());
    
    const matchesStatus = filterStatus === "all" || lead.status === filterStatus;
    const matchesPriority = filterPriority === "all" || 
      (lead.ai_score?.priority === filterPriority || lead.priority === filterPriority);
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleSendMessage = async (lead) => {
    try {
      await axios.post(`${API}/leads/${lead._id}/message`, {
        type: "immediate_follow_up",
        channel: "email"
      }, { withCredentials: true });
      
      alert("Message sent successfully!");
      await fetchAll();
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message");
    }
  };

  const renderOverview = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
      <DashboardCard 
        title="Total Visitors" 
        value={stats.total_visitors} 
        icon={Users} 
        trend={stats.visitor_trend}
        color="blue"
      />
      <DashboardCard 
        title="High Intent Leads" 
        value={stats.high_intent_leads} 
        icon={Target} 
        trend={stats.lead_trend}
        color="red"
      />
      <DashboardCard 
        title="Conversion Rate" 
        value={`${stats.conversion_rate}%`} 
        icon={TrendingUp} 
        trend={stats.conversion_trend}
        color="green"
      />
      <DashboardCard 
        title="Revenue Potential" 
        value={`$${stats.revenue_potential}`} 
        icon={DollarSign} 
        trend={stats.revenue_trend}
        color="amber"
      />
    </div>
  );

  const renderAnalytics = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="bg-white/5 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">Traffic Sources</h3>
        <div className="space-y-3">
          {analytics.traffic_sources?.map((source, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm">{source._id}</span>
              <span className="text-sm font-medium">{source.count}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className="bg-white/5 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">Device Breakdown</h3>
        <div className="space-y-3">
          {analytics.device_breakdown?.map((device, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm">{device._id}</span>
              <span className="text-sm font-medium">{device.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderLeads = () => (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search leads..."
              value={searchLead}
              onChange={(e) => setSearchLead(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-white/20"
            />
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-white/20"
          >
            <option value="all">All Status</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="converted">Converted</option>
            <option value="closed">Closed</option>
          </select>
          
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-white/20"
          >
            <option value="all">All Priority</option>
            <option value="hot">Hot</option>
            <option value="warm_high">Warm High</option>
            <option value="warm_low">Warm Low</option>
            <option value="cool">Cool</option>
            <option value="cold">Cold</option>
          </select>
        </div>
        
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid gap-3">
        {filteredLeads.map((lead) => (
          <LeadCard 
            key={lead._id} 
            lead={lead} 
            isExpanded={expandedLeads[lead._id]}
            onToggle={() => toggleLeadExpand(lead._id)}
            onSendMessage={() => handleSendMessage(lead)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="bg-white/5 border-b border-white/10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-bold">Dealer Command Center</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-sm text-white/60">
                {user?.email}
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {TABS.map((tabItem) => {
            const Icon = tabItem.icon;
            return (
              <button
                key={tabItem.id}
                onClick={() => setTab(tabItem.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === tabItem.id
                    ? 'bg-red-500 text-white'
                    : 'bg-white/5 hover:bg-white/10 text-white/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tabItem.label}
              </button>
            );
          })}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
          </div>
        )}

        {/* Content */}
        {!loading && (
          <>
            {tab === "overview" && renderOverview()}
            {tab === "analytics" && renderAnalytics()}
            {tab === "leads" && renderLeads()}
            
            {tab === "inventory" && (
              <div className="bg-white/5 rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-6">Inventory Management</h2>
                <p className="text-white/60">Inventory management features coming soon...</p>
              </div>
            )}
            
            {tab === "competitors" && (
              <div className="bg-white/5 rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-6">Competitor Intelligence</h2>
                <p className="text-white/60">Competitor analysis features coming soon...</p>
              </div>
            )}
            
            {tab === "messages" && (
              <div className="bg-white/5 rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-6">Message Center</h2>
                <p className="text-white/60">Message center features coming soon...</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

const DashboardCard = ({ title, value, icon: Icon, trend, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white/5 rounded-lg p-6 border border-white/10"
  >
    <div className="flex justify-between items-start mb-4">
      <div>
        <p className="text-white/60 text-sm">{title}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <div className="p-2 bg-white/10 rounded-lg">
        <Icon className="w-5 h-5" />
      </div>
    </div>
    
    {trend && (
      <div className={`flex items-center gap-1 text-sm ${
        trend > 0 ? 'text-green-400' : trend < 0 ? 'text-red-400' : 'text-white/60'
      }`}>
        {trend > 0 ? <TrendingUp className="w-4 h-4" /> : 
         trend < 0 ? <TrendingDown className="w-4 h-4" /> : null}
        {Math.abs(trend)}%
      </div>
    )}
  </motion.div>
);

const LeadCard = ({ lead, isExpanded, onToggle, onSendMessage }) => {
  const aiScore = lead.ai_score?.ai_score || lead.score || 0;
  const priority = lead.ai_score?.priority || lead.priority_tier || 'cold';
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`p-4 rounded-lg border ${PRIORITY_COLORS[priority]}`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-semibold">{lead.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs ${LEAD_COLORS[lead.status]}`}>
              {lead.status}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs ${LEAD_TIER_COLORS[priority]}`}>
              {priority}
            </span>
          </div>
          
          <div className="text-sm text-white/60 space-y-1">
            <p>{lead.email} • {lead.phone}</p>
            {lead.vehicle_title && <p>Interested in: {lead.vehicle_title}</p>}
            <p>AI Score: <span className="font-medium">{aiScore}</span></p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={onSendMessage}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            title="Send follow-up message"
          >
            <Send className="w-4 h-4" />
          </button>
          
          <button
            onClick={onToggle}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-4 pt-4 border-t border-white/10"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium mb-2">Lead Details</h4>
                <p>Source: {lead.source}</p>
                <p>Inquiry: {lead.inquiry_type}</p>
                <p>Created: {new Date(lead.created_at).toLocaleDateString()}</p>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">AI Insights</h4>
                {lead.ai_score?.insights?.map((insight, index) => (
                  <p key={index} className="text-white/60">• {insight}</p>
                )) || <p className="text-white/60">No insights available</p>}
              </div>
            </div>
            
            {lead.message && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Message</h4>
                <p className="text-white/60">{lead.message}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};