import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  LayoutDashboard, Car, Users, MessageSquare, Plus, Edit2,
  Trash2, CheckCircle, X, Eye, LogOut, Upload, Download,
  Image, Package, Phone, Mail, AlertCircle, Star, FileSpreadsheet
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TABS = [
  { id: "overview",   label: "Overview",   icon: LayoutDashboard },
  { id: "inventory",  label: "Inventory",  icon: Car },
  { id: "leads",      label: "Leads",      icon: Users },
  { id: "messages",   label: "Messages",   icon: MessageSquare },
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

const LEAD_COLORS = { new:"bg-blue-500/20 text-blue-400", contacted:"bg-yellow-500/20 text-yellow-400", converted:"bg-emerald-500/20 text-emerald-400", closed:"bg-white/8 text-white/30" };
const LEAD_TIER_COLORS = { hot: "bg-red-500/20 text-red-300", warm: "bg-[#C9A84C]/20 text-[#C9A84C]", cold: "bg-white/10 text-white/45" };

// CSV template columns
const CSV_COLS = ["title","make","model","year","price","original_price","mileage","condition","body_type","color","transmission","fuel_type","engine","description","features","images","status","is_featured"];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [allVehicles, setAllVehicles] = useState([]);
  const [leads, setLeads] = useState([]);
  const [messages, setMessages] = useState([]);
  const [insights, setInsights] = useState({ top_vehicle_views: [], high_intent_sessions: [] });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [searchVehicle, setSearchVehicle] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const csvInputRef = useRef(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sR, vR, lR, mR, iR] = await Promise.all([
        axios.get(`${API}/admin/stats`, { withCredentials: true }),
        axios.get(`${API}/vehicles`, { params: { limit: 200, status: "" }, withCredentials: true }),
        axios.get(`${API}/leads`, { withCredentials: true }),
        axios.get(`${API}/contact`, { withCredentials: true }),
        axios.get(`${API}/admin/insights`, { withCredentials: true }),
      ]);
      setStats(sR.data);
      setAllVehicles(vR.data.vehicles || []);
      setLeads(lR.data || []);
      setMessages(mR.data || []);
      setInsights(iR.data || { top_vehicle_views: [], high_intent_sessions: [] });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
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
      features: Array.isArray(v.features) ? v.features.join(", ") : v.features || "",
      images: imgs.join("\n"),
      original_price: v.original_price || "",
      mileage: v.mileage ?? "",
    });
    setPreviewImages(imgs);
    setFormError("");
    setShowForm(true);
  };

  // ─── Image upload ─────────────────────────────────────────
  const handleFileUpload = async (files) => {
    const validFiles = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (!validFiles.length) return;
    setUploadingImages(true);
    try {
      const urls = await Promise.all(validFiles.map(async (file) => {
        const fd = new FormData();
        fd.append("file", file);
        const { data } = await axios.post(`${API}/upload/image`, fd, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
        return data.url;
      }));
      const newImages = [...previewImages, ...urls];
      setPreviewImages(newImages);
      setFormData(p => ({ ...p, images: newImages.join("\n") }));
    } catch (e) {
      setFormError("Image upload failed. Check file types (JPG/PNG/WebP).");
    } finally {
      setUploadingImages(false);
    }
  };

  const removePreviewImage = (idx) => {
    const updated = previewImages.filter((_, i) => i !== idx);
    setPreviewImages(updated);
    setFormData(p => ({ ...p, images: updated.join("\n") }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFileUpload(e.dataTransfer.files);
  };

  // ─── Save vehicle ─────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const manualUrls = formData.images
        .split("\n")
        .map(u => u.trim())
        .filter(u => u.startsWith("http"));
      const allImages = [...new Set([...previewImages, ...manualUrls])];

      const payload = {
        ...formData,
        year: parseInt(formData.year),
        price: parseFloat(formData.price),
        original_price: formData.original_price ? parseFloat(formData.original_price) : null,
        mileage: formData.mileage !== "" ? parseInt(formData.mileage) : null,
        features: typeof formData.features === "string"
          ? formData.features.split(",").map(f => f.trim()).filter(Boolean)
          : formData.features,
        images: allImages,
      };

      if (editingVehicle) {
        await axios.put(`${API}/vehicles/${editingVehicle.id}`, payload, { withCredentials: true });
      } else {
        await axios.post(`${API}/vehicles`, payload, { withCredentials: true });
      }
      setShowForm(false);
      fetchAll();
    } catch (e) {
      setFormError(e?.response?.data?.detail || "Save failed — check all required fields.");
    } finally { setSaving(false); }
  };

  // ─── CSV / Excel import ───────────────────────────────────
  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      CSV_COLS,
      ["2024 Ford F-150 XLT","Ford","F-150",2024,58900,"",0,"new","Truck","Magnetic Gray","Automatic","Gasoline","3.5L V6","Great truck","Apple CarPlay, Heated Seats","https://example.com/img.jpg","available","false"],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Vehicles");
    XLSX.writeFile(wb, "BuyCar_Vehicle_Import_Template.xlsx");
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target.result, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
      setImportRows(rows.slice(0, 100));
      setShowImport(true);
    };
    reader.readAsBinaryString(file);
    e.target.value = "";
  };

  const handleBulkImport = async () => {
    setImporting(true);
    let success = 0;
    for (const row of importRows) {
      try {
        const features = row.features ? String(row.features).split(",").map(f => f.trim()).filter(Boolean) : [];
        const images   = row.images   ? String(row.images).split(",").map(u => u.trim()).filter(Boolean) : [];
        await axios.post(`${API}/vehicles`, {
          title: row.title || `${row.year} ${row.make} ${row.model}`,
          make: row.make, model: row.model,
          year: parseInt(row.year) || new Date().getFullYear(),
          price: parseFloat(row.price) || 0,
          original_price: row.original_price ? parseFloat(row.original_price) : null,
          mileage: row.mileage !== "" ? parseInt(row.mileage) : null,
          condition: row.condition || "used",
          body_type: row.body_type || "SUV",
          color: row.color || "", transmission: row.transmission || "Automatic",
          fuel_type: row.fuel_type || "Gasoline", engine: row.engine || "",
          description: row.description || "", features, images,
          status: row.status || "available",
          is_featured: String(row.is_featured).toLowerCase() === "true",
          vin: "", stock_number: "",
        }, { withCredentials: true });
        success++;
      } catch (e) { console.error("Import row error:", e); }
    }
    alert(`✅ Imported ${success} of ${importRows.length} vehicles successfully.`);
    setShowImport(false);
    setImportRows([]);
    fetchAll();
    setImporting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this vehicle?")) return;
    await axios.delete(`${API}/vehicles/${id}`, { withCredentials: true });
    fetchAll();
  };

  const handleStatusChange = async (id, status) => {
    await axios.patch(`${API}/vehicles/${id}/status`, { status }, { withCredentials: true });
    setAllVehicles(p => p.map(v => v.id === id ? { ...v, status } : v));
  };

  const handleLeadStatus = async (id, status) => {
    await axios.patch(`${API}/leads/${id}`, { status }, { withCredentials: true });
    setLeads(p => p.map(l => l.id === id ? { ...l, status } : l));
  };

  const handleMsgStatus = async (id) => {
    await axios.patch(`${API}/contact/${id}`, { status: "read" }, { withCredentials: true });
    setMessages(p => p.map(m => m.id === id ? { ...m, status: "read" } : m));
  };

  const filteredVehicles = allVehicles.filter(v => {
    const ms = !searchVehicle || v.title?.toLowerCase().includes(searchVehicle.toLowerCase()) || v.make?.toLowerCase().includes(searchVehicle.toLowerCase());
    const fs = filterStatus === "all" || v.status === filterStatus;
    return ms && fs;
  });

  const fmt = (v) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v);

  const F = ({ label, children, span2 = false }) => (
    <div className={span2 ? "md:col-span-2" : ""}>
      <label className="text-white/35 text-xs uppercase tracking-widest block mb-1.5">{label}</label>
      {children}
    </div>
  );

  const inp = "w-full bg-[#0F0F0F] border border-white/8 text-white placeholder-white/20 px-3 py-2.5 rounded-sm text-sm focus:border-[#C9A84C]/50";
  const sel = `${inp} appearance-none cursor-pointer`;

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex" data-testid="admin-dashboard">
      {/* Sidebar */}
      <div className="w-56 bg-[#0D0D0D] border-r border-white/8 flex flex-col shrink-0">
        <div className="p-5 border-b border-white/8">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#C9A84C] rounded-sm flex items-center justify-center">
              <span className="text-black font-black text-sm">BC</span>
            </div>
            <div>
              <span className="text-white font-black text-sm font-heading block leading-none">BuyCar</span>
              <span className="text-[#C9A84C] text-xs tracking-widest uppercase">Admin</span>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const badge = id === "leads" ? stats.new_leads : id === "messages" ? stats.new_messages : null;
            return (
              <button key={id} onClick={() => setTab(id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-sm text-sm font-medium transition-all ${tab === id ? "bg-[#C9A84C] text-black" : "text-white/40 hover:text-white hover:bg-white/5"}`}
                data-testid={`admin-tab-${id}`}>
                <span className="flex items-center gap-2.5"><Icon size={15} /> {label}</span>
                {badge > 0 && <span className={`text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center ${tab === id ? "bg-black text-[#C9A84C]" : "bg-[#C9A84C] text-black"}`}>{badge}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/8">
          <div className="px-3 py-2 mb-1">
            <p className="text-white text-xs font-semibold truncate">{user?.name}</p>
            <p className="text-white/25 text-xs truncate">{user?.email}</p>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2.5 text-white/30 hover:text-[#C9A84C] text-sm rounded-sm hover:bg-white/5 transition-colors"
            data-testid="admin-logout-btn">
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className="bg-[#0D0D0D] border-b border-white/8 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-white font-bold font-heading capitalize">{tab === "overview" ? "Dashboard Overview" : tab}</h1>
            <p className="text-white/25 text-xs">{new Date().toLocaleDateString("en-CA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
          </div>
          {tab === "inventory" && (
            <div className="flex items-center gap-2">
              <label className="cursor-pointer flex items-center gap-2 border border-white/10 hover:border-[#C9A84C]/40 text-white/50 hover:text-white font-medium px-4 py-2 rounded-sm text-sm transition-all" data-testid="import-csv-btn">
                <FileSpreadsheet size={15} /> Import Excel/CSV
                <input ref={csvInputRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleCsvFile} className="hidden" />
              </label>
              <button onClick={downloadTemplate}
                className="flex items-center gap-2 border border-white/10 hover:border-[#C9A84C]/40 text-white/50 hover:text-white text-sm px-3 py-2 rounded-sm transition-all"
                data-testid="download-template-btn" title="Download Excel template">
                <Download size={15} />
              </button>
              <button onClick={openAdd}
                className="flex items-center gap-2 bg-[#C9A84C] hover:bg-[#A88930] text-black font-bold px-4 py-2 rounded-sm text-sm transition-colors"
                data-testid="add-vehicle-btn">
                <Plus size={15} /> Add Vehicle
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === "overview" && (
                <div data-testid="admin-overview">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                    {[
                      { label: "Total Vehicles", val: stats.total_vehicles, color: "text-white" },
                      { label: "Available",       val: stats.available,      color: "text-emerald-400" },
                      { label: "Sold",            val: stats.sold,           color: "text-red-400" },
                      { label: "Total Leads",     val: stats.total_leads,    color: "text-blue-400" },
                      { label: "New Leads",       val: stats.new_leads,      color: "text-[#C9A84C]" },
                      { label: "Converted",       val: stats.converted,      color: "text-emerald-400" },
                      { label: "Messages",        val: stats.messages,       color: "text-purple-400" },
                      { label: "Unread Msgs",     val: stats.new_messages,   color: "text-orange-400" },
                    ].map(({ label, val, color }) => (
                      <div key={label} className="bg-[#111111] border border-white/8 rounded-sm p-4" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
                        <p className="text-white/30 text-xs uppercase tracking-widest mb-1">{label}</p>
                        <p className={`font-black text-3xl font-heading ${color}`}>{val ?? 0}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-[#111111] border border-white/8 rounded-sm p-4">
                      <h3 className="text-white font-semibold text-sm mb-3">Recent Leads</h3>
                      {leads.slice(0, 6).map(lead => (
                        <div key={lead.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                          <div>
                            <p className="text-white text-sm font-medium">{lead.name}</p>
                            <p className="text-white/30 text-xs">{lead.inquiry_type} · {new Date(lead.created_at).toLocaleDateString()}</p>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-sm font-semibold capitalize ${LEAD_COLORS[lead.status] || "bg-white/8 text-white/40"}`}>{lead.status}</span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-[#111111] border border-white/8 rounded-sm p-4">
                      <h3 className="text-white font-semibold text-sm mb-3">Quick Actions</h3>
                      <div className="space-y-2">
                        <button onClick={() => { setTab("inventory"); openAdd(); }}
                          className="w-full flex items-center gap-2 bg-[#C9A84C]/10 border border-[#C9A84C]/20 text-[#C9A84C] text-sm px-4 py-3 rounded-sm hover:bg-[#C9A84C]/15 transition-colors">
                          <Plus size={14} /> Add New Vehicle
                        </button>
                        <button onClick={() => setTab("leads")}
                          className="w-full flex items-center gap-2 bg-white/5 border border-white/8 text-white text-sm px-4 py-3 rounded-sm hover:bg-white/8 transition-colors">
                          <Users size={14} /> View All Leads ({stats.total_leads || 0})
                        </button>
                        <Link to="/" target="_blank"
                          className="w-full flex items-center gap-2 bg-white/5 border border-white/8 text-white text-sm px-4 py-3 rounded-sm hover:bg-white/8 transition-colors">
                          <Eye size={14} /> View Live Website
                        </Link>
                      </div>
                    </div>
                    <div className="bg-[#111111] border border-white/8 rounded-sm p-4">
                      <h3 className="text-white font-semibold text-sm mb-3">High-Intent Signals (7d)</h3>
                      <div className="space-y-2">
                        {insights.high_intent_sessions?.length ? insights.high_intent_sessions.slice(0, 5).map((row) => (
                          <div key={row.session_id} className="border border-white/8 rounded-sm p-2.5">
                            <p className="text-white text-xs font-medium truncate">{row.last_vehicle || "Multiple vehicles viewed"}</p>
                            <p className="text-white/30 text-[11px]">{row.vehicle_views} vehicle views · {row.events} total events</p>
                          </div>
                        )) : (
                          <p className="text-white/30 text-xs">No high-intent anonymous visitors detected yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* INVENTORY */}
              {tab === "inventory" && (
                <div data-testid="admin-inventory">
                  <div className="flex flex-col md:flex-row gap-3 mb-4">
                    <input value={searchVehicle} onChange={e => setSearchVehicle(e.target.value)}
                      placeholder="Search vehicles..." className={`flex-1 ${inp}`} data-testid="admin-vehicle-search" />
                    <div className="flex gap-2">
                      {["all","available","sold","pending"].map(s => (
                        <button key={s} onClick={() => setFilterStatus(s)}
                          className={`px-3 py-2 text-xs font-semibold rounded-sm border transition-all capitalize ${filterStatus === s ? "bg-[#C9A84C] border-[#C9A84C] text-black" : "border-white/8 text-white/40 hover:border-white/20"}`}
                          data-testid={`admin-status-filter-${s}`}>{s}</button>
                      ))}
                    </div>
                  </div>
                  <p className="text-white/25 text-xs mb-3">{filteredVehicles.length} vehicles</p>
                  <div className="space-y-2">
                    {filteredVehicles.map(v => (
                      <div key={v.id} className="bg-[#111111] border border-white/8 rounded-sm p-3 flex items-center gap-3" data-testid={`admin-vehicle-row-${v.id}`}>
                        <div className="w-16 h-12 shrink-0 rounded-sm overflow-hidden bg-[#181818]">
                          {v.images?.[0] ? <img src={v.images[0]} alt={v.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Image size={14} className="text-white/20" /></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-white font-medium text-sm truncate">{v.title}</p>
                            {v.is_featured && <Star size={10} className="text-[#C9A84C]" fill="#C9A84C" />}
                          </div>
                          <p className="text-white/30 text-xs">{fmt(v.price)} · {v.condition} · {v.body_type}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <select value={v.status} onChange={e => handleStatusChange(v.id, e.target.value)}
                            className={`text-xs border rounded-sm py-1 px-2 appearance-none cursor-pointer ${v.status === "available" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : v.status === "sold" ? "bg-red-500/10 border-red-500/20 text-red-400" : "bg-yellow-500/10 border-yellow-500/20 text-yellow-400"}`}
                            data-testid={`vehicle-status-select-${v.id}`}>
                            <option value="available" className="bg-[#111111] text-white">Available</option>
                            <option value="sold" className="bg-[#111111] text-white">Sold</option>
                            <option value="pending" className="bg-[#111111] text-white">Pending</option>
                          </select>
                          <Link to={`/vehicle/${v.id}`} target="_blank" className="p-1.5 text-white/25 hover:text-white rounded-sm hover:bg-white/5 transition-colors"><Eye size={14} /></Link>
                          <button onClick={() => openEdit(v)} className="p-1.5 text-white/25 hover:text-blue-400 rounded-sm hover:bg-white/5 transition-colors" data-testid={`edit-vehicle-btn-${v.id}`}><Edit2 size={14} /></button>
                          <button onClick={() => handleDelete(v.id)} className="p-1.5 text-white/25 hover:text-red-400 rounded-sm hover:bg-white/5 transition-colors" data-testid={`delete-vehicle-btn-${v.id}`}><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LEADS */}
              {tab === "leads" && (
                <div data-testid="admin-leads" className="space-y-2">
                  {leads.length === 0 ? (
                    <div className="text-center py-16 text-white/25">No leads yet.</div>
                  ) : leads.map(lead => (
                    <div key={lead.id} className="bg-[#111111] border border-white/8 rounded-sm p-4 flex items-start gap-4" data-testid={`lead-row-${lead.id}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="text-white font-semibold text-sm">{lead.name}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-sm font-semibold capitalize ${LEAD_COLORS[lead.status] || "bg-white/8 text-white/40"}`}>{lead.status}</span>
                          <span className="bg-white/5 border border-white/8 text-white/40 text-xs px-2 py-0.5 rounded-sm capitalize">{lead.inquiry_type}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-sm font-semibold uppercase ${LEAD_TIER_COLORS[lead.intent_tier] || "bg-white/10 text-white/45"}`}>{lead.intent_tier || "cold"} {lead.intent_score ? `(${lead.intent_score})` : ""}</span>
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs text-white/30 mb-1">
                          <span className="flex items-center gap-1"><Phone size={10} /> {lead.phone}</span>
                          <span className="flex items-center gap-1"><Mail size={10} /> {lead.email}</span>
                        </div>
                        {lead.vehicle_title && <p className="text-white/30 text-xs">Vehicle: {lead.vehicle_title}</p>}
                        {lead.message && <p className="text-white/40 text-xs mt-1 truncate">{lead.message}</p>}
                        <p className="text-white/15 text-xs mt-1">{new Date(lead.created_at).toLocaleString()} · {lead.source}</p>
                      </div>
                      <select value={lead.status} onChange={e => handleLeadStatus(lead.id, e.target.value)}
                        className="text-xs bg-[#181818] border border-white/8 text-white py-1.5 px-2 rounded-sm appearance-none cursor-pointer shrink-0"
                        data-testid={`lead-status-select-${lead.id}`}>
                        <option value="new" className="bg-[#181818]">New</option>
                        <option value="contacted" className="bg-[#181818]">Contacted</option>
                        <option value="converted" className="bg-[#181818]">Converted</option>
                        <option value="closed" className="bg-[#181818]">Closed</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {/* MESSAGES */}
              {tab === "messages" && (
                <div data-testid="admin-messages" className="space-y-2">
                  {messages.length === 0 ? <div className="text-center py-16 text-white/25">No messages.</div>
                  : messages.map(msg => (
                    <div key={msg.id} className={`bg-[#111111] border rounded-sm p-4 ${msg.status === "new" ? "border-[#C9A84C]/25" : "border-white/8"}`} data-testid={`message-row-${msg.id}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-white font-semibold text-sm">{msg.name}</p>
                            {msg.status === "new" && <span className="bg-[#C9A84C] text-black text-xs px-1.5 py-0.5 rounded-sm font-bold">New</span>}
                          </div>
                          <div className="flex gap-3 text-xs text-white/30 mb-2"><span>{msg.email}</span>{msg.phone && <span>{msg.phone}</span>}</div>
                          {msg.subject && <p className="text-white/50 text-xs font-medium mb-1">{msg.subject}</p>}
                          <p className="text-white/65 text-sm leading-relaxed">{msg.message}</p>
                          <p className="text-white/15 text-xs mt-2">{new Date(msg.created_at).toLocaleString()}</p>
                        </div>
                        {msg.status === "new" && (
                          <button onClick={() => handleMsgStatus(msg.id)}
                            className="shrink-0 text-xs text-white/25 hover:text-emerald-400 flex items-center gap-1 transition-colors"
                            data-testid={`mark-read-btn-${msg.id}`}>
                            <CheckCircle size={12} /> Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ─── Vehicle Form Modal ───────────────────────────────── */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto py-6 px-4 bg-black/80 backdrop-blur-sm" data-testid="vehicle-form-modal">
            <motion.div initial={{ opacity: 0, scale: 0.94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 24 }}
              className="bg-[#111111] border border-white/10 rounded-sm w-full max-w-2xl my-auto">
              <div className="flex items-center justify-between p-5 border-b border-white/8">
                <h2 className="text-white font-bold font-heading">{editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}</h2>
                <button onClick={() => setShowForm(false)} className="text-white/30 hover:text-white transition-colors" data-testid="close-form-btn"><X size={18} /></button>
              </div>

              <form onSubmit={handleSave} className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
                {formError && (
                  <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-sm">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" /> {formError}
                  </div>
                )}

                {/* Section: Basic Info */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-4 bg-[#C9A84C] rounded-full" />
                    <p className="text-white/50 text-xs uppercase tracking-widest">Basic Info</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <F label="Title *" span2><input required value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} placeholder="2024 Ford F-150 XLT" className={inp} data-testid="form-title" /></F>
                    <F label="Make *"><select required value={formData.make} onChange={e => setFormData(p => ({ ...p, make: e.target.value }))} className={sel} data-testid="form-make"><option value="" className="bg-[#111111]">Select Make</option>{MAKES.map(m => <option key={m} value={m} className="bg-[#111111]">{m}</option>)}</select></F>
                    <F label="Model *"><input required value={formData.model} onChange={e => setFormData(p => ({ ...p, model: e.target.value }))} placeholder="F-150" className={inp} data-testid="form-model" /></F>
                    <F label="Year *"><input required type="number" min="1990" max={new Date().getFullYear()+1} value={formData.year} onChange={e => setFormData(p => ({ ...p, year: e.target.value }))} className={inp} data-testid="form-year" /></F>
                    <F label="Condition *"><select required value={formData.condition} onChange={e => setFormData(p => ({ ...p, condition: e.target.value }))} className={sel} data-testid="form-condition">{["new","used","certified"].map(c => <option key={c} value={c} className="bg-[#111111] capitalize">{c === "certified" ? "Certified Pre-Owned" : c.charAt(0).toUpperCase()+c.slice(1)}</option>)}</select></F>
                    <F label="Body Type"><select value={formData.body_type} onChange={e => setFormData(p => ({ ...p, body_type: e.target.value }))} className={sel} data-testid="form-body-type">{BODY_TYPES.map(t => <option key={t} value={t} className="bg-[#111111]">{t}</option>)}</select></F>
                  </div>
                </div>

                {/* Section: Pricing */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-4 bg-[#C9A84C] rounded-full" />
                    <p className="text-white/50 text-xs uppercase tracking-widest">Pricing & Status</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <F label="Price (CAD) *"><input required type="number" step="100" value={formData.price} onChange={e => setFormData(p => ({ ...p, price: e.target.value }))} placeholder="45000" className={inp} data-testid="form-price" /></F>
                    <F label="Was / Strike-through Price"><input type="number" step="100" value={formData.original_price} onChange={e => setFormData(p => ({ ...p, original_price: e.target.value }))} placeholder="Optional" className={inp} data-testid="form-original-price" /></F>
                    <F label="Status"><select value={formData.status} onChange={e => setFormData(p => ({ ...p, status: e.target.value }))} className={sel} data-testid="form-status">{["available","sold","pending"].map(s => <option key={s} value={s} className="bg-[#111111] capitalize">{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select></F>
                    <F label="Stock Number"><input value={formData.stock_number} onChange={e => setFormData(p => ({ ...p, stock_number: e.target.value }))} placeholder="F24-001" className={inp} data-testid="form-stock-number" /></F>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <input type="checkbox" id="is_featured" checked={formData.is_featured} onChange={e => setFormData(p => ({ ...p, is_featured: e.target.checked }))} className="w-4 h-4 accent-[#C9A84C]" data-testid="form-is-featured" />
                    <label htmlFor="is_featured" className="text-white/60 text-sm cursor-pointer flex items-center gap-1.5"><Star size={13} className="text-[#C9A84C]" /> Feature on homepage</label>
                  </div>
                </div>

                {/* Section: Vehicle Details */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-4 bg-[#C9A84C] rounded-full" />
                    <p className="text-white/50 text-xs uppercase tracking-widest">Vehicle Details</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <F label="Mileage (km) — leave empty for new"><input type="number" value={formData.mileage} onChange={e => setFormData(p => ({ ...p, mileage: e.target.value }))} placeholder="0" className={inp} data-testid="form-mileage" /></F>
                    <F label="Colour"><input value={formData.color} onChange={e => setFormData(p => ({ ...p, color: e.target.value }))} placeholder="Magnetic Gray" className={inp} data-testid="form-color" /></F>
                    <F label="Transmission"><select value={formData.transmission} onChange={e => setFormData(p => ({ ...p, transmission: e.target.value }))} className={sel} data-testid="form-transmission">{TRANSMISSIONS.map(t => <option key={t} value={t} className="bg-[#111111]">{t}</option>)}</select></F>
                    <F label="Fuel Type"><select value={formData.fuel_type} onChange={e => setFormData(p => ({ ...p, fuel_type: e.target.value }))} className={sel} data-testid="form-fuel-type">{FUEL_TYPES.map(f => <option key={f} value={f} className="bg-[#111111]">{f}</option>)}</select></F>
                    <F label="Engine" span2><input value={formData.engine} onChange={e => setFormData(p => ({ ...p, engine: e.target.value }))} placeholder="3.5L EcoBoost V6" className={inp} data-testid="form-engine" /></F>
                  </div>
                </div>

                {/* Section: Content */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-4 bg-[#C9A84C] rounded-full" />
                    <p className="text-white/50 text-xs uppercase tracking-widest">Description & Features</p>
                  </div>
                  <div className="space-y-3">
                    <F label="Description" span2>
                      <textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Describe the vehicle..." className={`${inp} resize-none`} data-testid="form-description" />
                    </F>
                    <F label="Features (comma separated)" span2>
                      <textarea value={formData.features} onChange={e => setFormData(p => ({ ...p, features: e.target.value }))} rows={2} placeholder="Apple CarPlay, Heated Seats, Backup Camera, Remote Start..." className={`${inp} resize-none`} data-testid="form-features" />
                    </F>
                  </div>
                </div>

                {/* Section: Images */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-4 bg-[#C9A84C] rounded-full" />
                    <p className="text-white/50 text-xs uppercase tracking-widest">Vehicle Photos</p>
                  </div>

                  {/* Drag & drop zone */}
                  <div
                    onDragOver={e => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={`dropzone border-2 border-dashed rounded-sm p-6 text-center cursor-pointer mb-3 transition-all ${dragging ? "dragging" : "border-white/10 hover:border-[#C9A84C]/30"}`}
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="image-dropzone"
                  >
                    <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={e => handleFileUpload(e.target.files)} className="hidden" />
                    <Upload size={22} className={`mx-auto mb-2 ${dragging ? "text-[#C9A84C]" : "text-white/30"}`} />
                    <p className="text-white/50 text-sm font-medium">
                      {uploadingImages ? "Uploading..." : "Drag & drop photos or click to browse"}
                    </p>
                    <p className="text-white/25 text-xs mt-1">JPG, PNG, WebP — multiple files accepted</p>
                  </div>

                  {/* Image previews */}
                  {previewImages.length > 0 && (
                    <div className="img-preview-grid mb-3">
                      {previewImages.map((url, i) => (
                        <div key={i} className="relative group">
                          <img src={url} alt={`preview ${i+1}`} className="w-full h-16 object-cover rounded-sm border border-white/8" />
                          <button type="button" onClick={() => removePreviewImage(i)}
                            className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            data-testid={`remove-image-${i}`}>
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* URL fallback */}
                  <div>
                    <p className="text-white/25 text-xs mb-1.5">Or paste image URLs (one per line):</p>
                    <textarea value={formData.images} onChange={e => setFormData(p => ({ ...p, images: e.target.value }))}
                      rows={2} placeholder="https://example.com/car1.jpg" className={`${inp} font-mono text-xs resize-none`} data-testid="form-images" />
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-50 text-black font-bold py-3 rounded-sm transition-all flex items-center justify-center gap-2"
                    data-testid="save-vehicle-btn">
                    {saving ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <><CheckCircle size={15} /> {editingVehicle ? "Save Changes" : "Add Vehicle"}</>}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="px-6 border border-white/10 text-white/50 hover:text-white rounded-sm transition-colors" data-testid="cancel-form-btn">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ─── CSV Import Preview Modal ─────────────────────────── */}
      <AnimatePresence>
        {showImport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/80 backdrop-blur-sm" data-testid="import-modal">
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
              className="bg-[#111111] border border-white/10 rounded-sm w-full max-w-3xl">
              <div className="flex items-center justify-between p-5 border-b border-white/8">
                <div>
                  <h2 className="text-white font-bold font-heading">Import Preview</h2>
                  <p className="text-white/30 text-xs mt-0.5">{importRows.length} vehicles ready to import</p>
                </div>
                <button onClick={() => setShowImport(false)} className="text-white/30 hover:text-white transition-colors"><X size={18} /></button>
              </div>
              <div className="p-5 max-h-[55vh] overflow-y-auto">
                <div className="space-y-2">
                  {importRows.slice(0, 10).map((row, i) => (
                    <div key={i} className="bg-[#0A0A0A] border border-white/8 rounded-sm p-3 flex items-center gap-3">
                      <span className="w-6 h-6 bg-[#C9A84C]/10 text-[#C9A84C] text-xs font-bold rounded-sm flex items-center justify-center shrink-0">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{row.title || `${row.year} ${row.make} ${row.model}`}</p>
                        <p className="text-white/30 text-xs">${row.price} · {row.condition} · {row.body_type}</p>
                      </div>
                    </div>
                  ))}
                  {importRows.length > 10 && <p className="text-white/25 text-xs text-center py-2">+{importRows.length - 10} more vehicles...</p>}
                </div>
              </div>
              <div className="p-5 border-t border-white/8 flex gap-3">
                <button onClick={handleBulkImport} disabled={importing}
                  className="flex-1 bg-[#C9A84C] hover:bg-[#A88930] disabled:opacity-50 text-black font-bold py-3 rounded-sm flex items-center justify-center gap-2"
                  data-testid="confirm-import-btn">
                  {importing ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <><Package size={15} /> Import {importRows.length} Vehicles</>}
                </button>
                <button onClick={() => setShowImport(false)} className="px-6 border border-white/10 text-white/50 hover:text-white rounded-sm transition-colors">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
