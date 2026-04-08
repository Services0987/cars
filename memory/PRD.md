# BuyCar Edmonton - Product Requirements Document

## Project Overview
**Name:** BuyCar Edmonton  
**Type:** Full-Stack Automotive Dealership Website + Lead Generation System  
**Location:** Edmonton, Alberta, Canada  
**Started:** April 2026  
**Stack:** React 19 + FastAPI + MongoDB  

## Problem Statement
Build a world-class multimillion-dollar professional vehicle dealership website for an Edmonton, Alberta auto dealer. Must be a top-tier lead generator from day one with an ultra-premium UI/UX that builds trust with customers. Needs an easy-to-use admin CMS for inventory management.

## Target Audience
- Edmonton & Alberta car buyers (aged 25-65)
- First-time buyers, families, work truck seekers
- People searching for vehicle deals online
- Trade-in sellers

## Architecture

### Backend (FastAPI + MongoDB)
- `server.py` - All endpoints (auth, vehicles, leads, contact, admin stats)
- Database: `buycar_edmonton` (MongoDB)
- JWT Authentication with bcrypt password hashing
- Admin seeding on startup

### Frontend (React + Tailwind + Framer Motion)
- `App.js` - Main routing
- `contexts/AuthContext.jsx` - Auth state
- `pages/Home.jsx` - Hero + featured vehicles + CTAs
- `pages/Inventory.jsx` - Browse all vehicles with filters
- `pages/VehicleDetail.jsx` - Single vehicle + lead form
- `pages/Financing.jsx` - Payment calculator + pre-approval
- `pages/TradeIn.jsx` - Trade-in estimator
- `pages/About.jsx` - About page
- `pages/Contact.jsx` - Contact form
- `pages/admin/AdminLogin.jsx` - Admin login
- `pages/admin/AdminDashboard.jsx` - Full CMS
- `components/Navbar.jsx` - Glass navbar
- `components/Footer.jsx` - Footer
- `components/VehicleCard.jsx` - Vehicle card with hover
- `components/ChatBot.jsx` - Free rule-based chatbot
- `components/ExitIntentPopup.jsx` - Exit intent lead capture
- `components/ProtectedRoute.jsx` - Auth guard

## What's Been Implemented (April 2026)

### Premium UI Upgrade (April 2026 - Session 2) ✅
- [x] Champagne Gold color scheme (#C9A84C) — replaced aggressive red
- [x] Scroll-to-top on every navigation change
- [x] Clickable vehicle card images → link to detail page
- [x] Full-screen Lightbox with smooth AnimatePresence slide animations
- [x] Keyboard navigation in lightbox (← → ESC), zoom, thumbnails
- [x] Smart Financing Calculator — HTML5 range sliders, live payment, breakdown bar
- [x] Admin drag & drop image upload (saves to /uploads/)
- [x] Admin CSV/Excel bulk import with preview + downloadable template
- [x] Organized vehicle form (sections: Basic Info, Pricing, Details, Images)
- [x] Vehicle gallery smooth slide animations with direction tracking
- [x] Dark premium UI (Obsidian black, Signal Red #FF2A00 accents)
- [x] Cinematic hero with animated search form
- [x] Vehicle inventory with 8 seeded sample vehicles
- [x] Full inventory page with multi-filter search
- [x] Vehicle detail pages with image gallery + lead capture
- [x] Admin dashboard (overview, inventory CRUD, leads, messages)
- [x] JWT auth with admin login
- [x] Free rule-based AI chatbot for lead capture
- [x] Exit-intent popup lead capture
- [x] Financing calculator + pre-approval form
- [x] Trade-in estimator
- [x] Contact form
- [x] About page
- [x] Fully functional lead management system

### Lead Generation Tools ✅
- [x] Vehicle inquiry forms (quote/test drive/financing)
- [x] Financing pre-approval form
- [x] Trade-in capture form
- [x] Contact form
- [x] Chatbot lead capture (free, rule-based)
- [x] Exit intent popup
- [x] Phone/CTA buttons throughout

### SEO ✅
- [x] Edmonton-specific page titles
- [x] Meta description optimization
- [x] Local keyword targeting (Edmonton, Alberta)
- [x] Semantic HTML structure

## Admin Credentials
- URL: /admin
- Email: admin@buycar.ca
- Password: BuyCar2024!

## Prioritized Backlog

### P0 (Critical - Next Sprint)
- [ ] Real vehicle image upload (object storage integration)
- [ ] Email notifications for new leads (SendGrid/Resend)
- [ ] SEO schema markup (JSON-LD Vehicle/LocalBusiness)
- [ ] Google Business Profile optimization guide

### P1 (High Priority)
- [ ] WhatsApp CTA integration  
- [ ] Vehicle comparison tool (side-by-side)
- [ ] Price drop alert email signup
- [ ] Google Analytics / conversion tracking
- [ ] Mobile app optimization
- [ ] More vehicle filter options (VIN search)

### P2 (Enhancement)
- [ ] Google Ads tracking pixels
- [ ] Facebook Pixel integration
- [ ] Customer reviews/testimonials from Google API
- [ ] Competitor inventory scraper
- [ ] Newsletter/email marketing integration
- [ ] Vehicle photo 360-degree viewer

## Next Tasks
1. Connect domain (buycarEdmonton.ca) + SSL certificate
2. Set up Google Business Profile  
3. Add real vehicle inventory with proper photos
4. Set up email notifications for leads
5. Add Google Analytics tracking
6. Submit sitemap to Google Search Console
