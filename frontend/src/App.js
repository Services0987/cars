import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ChatBot from "./components/ChatBot";
import ExitIntentPopup from "./components/ExitIntentPopup";
import VisitorTracker from "./components/VisitorTracker";
import Home from "./pages/Home";
import Inventory from "./pages/Inventory";
import VehicleDetail from "./pages/VehicleDetail";
import Financing from "./pages/Financing";
import TradeIn from "./pages/TradeIn";
import About from "./pages/About";
import Contact from "./pages/Contact";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import "./App.css";

const PublicLayout = ({ children }) => (
  <>
    <Navbar />
    {children}
    <Footer />
    <ChatBot />
    <ExitIntentPopup />
  </>
);

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <VisitorTracker />
        <ScrollToTop />
        <Routes>
          <Route path="/"              element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/inventory"     element={<PublicLayout><Inventory /></PublicLayout>} />
          <Route path="/vehicle/:id"   element={<PublicLayout><VehicleDetail /></PublicLayout>} />
          <Route path="/financing"     element={<PublicLayout><Financing /></PublicLayout>} />
          <Route path="/trade-in"      element={<PublicLayout><TradeIn /></PublicLayout>} />
          <Route path="/about"         element={<PublicLayout><About /></PublicLayout>} />
          <Route path="/contact"       element={<PublicLayout><Contact /></PublicLayout>} />
          <Route path="/admin"         element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
