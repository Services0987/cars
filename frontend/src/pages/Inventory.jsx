import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import VehicleCard from "../components/VehicleCard";
import { Search, SlidersHorizontal, X, ChevronDown, LayoutGrid, List, Filter } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MAKES = ["All Makes", "Ford", "Toyota", "Chevrolet", "Honda", "Jeep", "Tesla", "BMW", "Mercedes", "Dodge", "Ram", "Nissan", "Hyundai", "Kia"];
const BODY_TYPES = ["All Types", "Truck", "SUV", "Sedan", "Coupe", "Hatchback", "Minivan", "Convertible"];
const FUEL_TYPES = ["All Fuel", "Gasoline", "Diesel", "Electric", "Hybrid"];
const CONDITIONS = ["All", "new", "used", "certified"];
const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Year: Newest", value: "year_desc" },
];
const PRICE_RANGES = [
  { label: "Any Price", min: null, max: null },
  { label: "Under $25,000", min: null, max: 25000 },
  { label: "$25,000 – $50,000", min: 25000, max: 50000 },
  { label: "$50,000 – $75,000", min: 50000, max: 75000 },
  { label: "$75,000+", min: 75000, max: null },
];

export default function Inventory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);

  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    make: searchParams.get("make") || "",
    body_type: searchParams.get("body_type") || "",
    condition: searchParams.get("condition") || "",
    fuel_type: searchParams.get("fuel_type") || "",
    min_price: searchParams.get("min_price") || "",
    max_price: searchParams.get("max_price") || "",
    sort: "newest",
  });

  useEffect(() => {
    document.title = "Used & New Cars, Trucks, SUVs For Sale | BuyCar Edmonton";
    fetchVehicles(0);
  }, []);

  const fetchVehicles = useCallback(async (pageNum = 0) => {
    setLoading(true);
    try {
      const params = { skip: pageNum * 12, limit: 12, status: "available" };
      if (filters.search) params.search = filters.search;
      if (filters.make && filters.make !== "All Makes") params.make = filters.make;
      if (filters.body_type && filters.body_type !== "All Types") params.body_type = filters.body_type;
      if (filters.condition && filters.condition !== "All") params.condition = filters.condition;
      if (filters.fuel_type && filters.fuel_type !== "All Fuel") params.fuel_type = filters.fuel_type;
      if (filters.min_price) params.min_price = parseFloat(filters.min_price);
      if (filters.max_price) params.max_price = parseFloat(filters.max_price);

      const { data } = await axios.get(`${API}/vehicles`, { params });
      let veh = data.vehicles || [];

      if (filters.sort === "price_asc") veh.sort((a, b) => a.price - b.price);
      else if (filters.sort === "price_desc") veh.sort((a, b) => b.price - a.price);
      else if (filters.sort === "year_desc") veh.sort((a, b) => b.year - a.year);

      setVehicles(pageNum === 0 ? veh : (prev) => [...prev, ...veh]);
      setTotal(data.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    fetchVehicles(0);
  };

  const applyFilters = () => {
    setPage(0);
    fetchVehicles(0);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters({ search: "", make: "", body_type: "", condition: "", fuel_type: "", min_price: "", max_price: "", sort: "newest" });
    setPage(0);
    setTimeout(() => fetchVehicles(0), 50);
  };

  const activeFilterCount = [filters.make, filters.body_type, filters.condition, filters.fuel_type, filters.min_price, filters.max_price]
    .filter(v => v && v !== "All Makes" && v !== "All Types" && v !== "All Fuel" && v !== "All").length;

  return (
    <div className="min-h-screen bg-[#0A0A0A] pt-24">
      {/* Header */}
      <div className="bg-[#141414] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black font-heading text-white">
                Vehicle Inventory
              </h1>
              <p className="text-white/50 text-sm mt-1">
                {loading ? "Loading..." : `${total} vehicles available in Edmonton, AB`}
              </p>
            </div>
            <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
              <div className="flex-1 relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search vehicles..."
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white pl-9 pr-4 py-2.5 rounded-sm text-sm"
                  data-testid="inventory-search-input"
                />
              </div>
              <button
                type="submit"
                onClick={applyFilters}
                className="bg-[#C9A84C] text-white px-4 py-2.5 rounded-sm text-sm font-semibold"
                data-testid="inventory-search-btn"
              >
                Search
              </button>
            </form>
          </div>

          {/* Quick filter chips */}
          <div className="flex flex-wrap gap-2 mt-4">
            {CONDITIONS.map((c) => (
              <button
                key={c}
                onClick={() => { handleFilterChange("condition", c === "All" ? "" : c); applyFilters(); }}
                className={`px-4 py-1.5 text-xs font-semibold rounded-sm border transition-all capitalize ${
                  (c === "All" && !filters.condition) || filters.condition === c
                    ? "bg-[#C9A84C] border-[#C9A84C] text-white"
                    : "border-white/10 text-white/60 hover:border-white/30 hover:text-white"
                }`}
                data-testid={`condition-filter-${c}`}
              >
                {c === "All" ? "All Vehicles" : c === "new" ? "New" : c === "used" ? "Used" : "Certified"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between mb-6 gap-4">
          {/* Left controls */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 border rounded-sm text-sm font-semibold transition-all ${
                showFilters ? "bg-[#C9A84C] border-[#C9A84C] text-white" : "border-white/10 text-white/70 hover:border-white/30"
              }`}
              data-testid="filter-toggle-btn"
            >
              <SlidersHorizontal size={15} />
              Filters
              {activeFilterCount > 0 && (
                <span className="bg-white text-[#C9A84C] text-xs font-black w-5 h-5 rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="text-white/40 hover:text-white text-xs flex items-center gap-1" data-testid="clear-filters-btn">
                <X size={12} /> Clear all
              </button>
            )}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-3">
            <select
              value={filters.sort}
              onChange={(e) => { handleFilterChange("sort", e.target.value); setTimeout(applyFilters, 0); }}
              className="bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm appearance-none cursor-pointer"
              data-testid="sort-select"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value} className="bg-[#1A1A1A]">{o.label}</option>
              ))}
            </select>
            <div className="flex border border-white/10 rounded-sm overflow-hidden">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 ${viewMode === "grid" ? "bg-[#C9A84C] text-white" : "text-white/40 hover:text-white"}`}
                data-testid="grid-view-btn"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 ${viewMode === "list" ? "bg-[#C9A84C] text-white" : "text-white/40 hover:text-white"}`}
                data-testid="list-view-btn"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-[#141414] border border-white/10 rounded-sm p-6 mb-6"
            data-testid="filters-panel"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest mb-2 block">Make</label>
                <select
                  value={filters.make}
                  onChange={(e) => handleFilterChange("make", e.target.value)}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm appearance-none"
                  data-testid="make-filter"
                >
                  {MAKES.map((m) => <option key={m} value={m === "All Makes" ? "" : m} className="bg-[#1A1A1A]">{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest mb-2 block">Body Type</label>
                <select
                  value={filters.body_type}
                  onChange={(e) => handleFilterChange("body_type", e.target.value)}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm appearance-none"
                  data-testid="body-type-filter"
                >
                  {BODY_TYPES.map((t) => <option key={t} value={t === "All Types" ? "" : t} className="bg-[#1A1A1A]">{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest mb-2 block">Fuel Type</label>
                <select
                  value={filters.fuel_type}
                  onChange={(e) => handleFilterChange("fuel_type", e.target.value)}
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm appearance-none"
                  data-testid="fuel-type-filter"
                >
                  {FUEL_TYPES.map((f) => <option key={f} value={f === "All Fuel" ? "" : f} className="bg-[#1A1A1A]">{f}</option>)}
                </select>
              </div>
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest mb-2 block">Min Price</label>
                <input
                  type="number"
                  value={filters.min_price}
                  onChange={(e) => handleFilterChange("min_price", e.target.value)}
                  placeholder="$0"
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm"
                  data-testid="min-price-filter"
                />
              </div>
              <div>
                <label className="text-white/50 text-xs uppercase tracking-widest mb-2 block">Max Price</label>
                <input
                  type="number"
                  value={filters.max_price}
                  onChange={(e) => handleFilterChange("max_price", e.target.value)}
                  placeholder="Any"
                  className="w-full bg-[#1A1A1A] border border-white/10 text-white text-sm py-2 px-3 rounded-sm"
                  data-testid="max-price-filter"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={applyFilters}
                  className="w-full bg-[#C9A84C] hover:bg-[#A88930] text-white font-bold py-2 px-4 rounded-sm text-sm transition-colors"
                  data-testid="apply-filters-btn"
                >
                  Apply Filters
                </button>
              </div>
            </div>

            {/* Price quick select */}
            <div className="flex flex-wrap gap-2 mt-4">
              {PRICE_RANGES.map((r) => (
                <button
                  key={r.label}
                  onClick={() => {
                    handleFilterChange("min_price", r.min || "");
                    handleFilterChange("max_price", r.max || "");
                  }}
                  className={`text-xs px-3 py-1.5 border rounded-sm transition-all ${
                    filters.min_price == r.min && filters.max_price == r.max
                      ? "bg-[#C9A84C] border-[#C9A84C] text-white"
                      : "border-white/10 text-white/60 hover:border-white/30"
                  }`}
                  data-testid={`price-range-${r.label.replace(/\s+/g, "-").toLowerCase()}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Results */}
        {loading && vehicles.length === 0 ? (
          <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-80 skeleton rounded-sm" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-white/20 text-6xl mb-4">🔍</div>
            <h3 className="text-white font-bold text-xl mb-2">No vehicles found</h3>
            <p className="text-white/50 mb-6">Try adjusting your search filters</p>
            <button onClick={clearFilters} className="bg-[#C9A84C] text-white px-6 py-3 rounded-sm font-semibold" data-testid="no-results-clear-btn">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 max-w-2xl"}`}>
            {vehicles.map((v, i) => <VehicleCard key={v.id} vehicle={v} index={i} />)}
          </div>
        )}

        {/* Load more */}
        {!loading && vehicles.length < total && (
          <div className="text-center mt-10">
            <button
              onClick={() => { const nextPage = page + 1; setPage(nextPage); fetchVehicles(nextPage); }}
              className="bg-white/5 border border-white/10 hover:bg-white/10 text-white font-semibold px-8 py-3 rounded-sm transition-all"
              data-testid="load-more-btn"
            >
              Load More ({total - vehicles.length} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
