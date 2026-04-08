import React from 'react';
import './LuxuryHero.css';

const LuxuryHero = () => {
  return (
    <section id="home" className="luxury-hero">
      {/* Background Elements */}
      <div className="hero-background">
        <div className="hero-gradient"></div>
        <div className="hero-overlay"></div>
        <div className="hero-particles">
          {[...Array(50)].map((_, i) => (
            <div key={i} className="particle" style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${3 + Math.random() * 2}s`
            }}></div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="hero-content">
        <div className="hero-text">
          {/* Pre-title */}
          <div className="hero-pre-title animate-up" style={{ animationDelay: '0.2s' }}>
            <span className="pre-title-text">EXCLUSIVE COLLECTION</span>
            <div className="pre-title-line"></div>
          </div>

          {/* Main Title */}
          <h1 className="hero-title animate-up" style={{ animationDelay: '0.4s' }}>
            Experience
            <span className="title-accent"> Luxury</span>
            <br />
            Redefined
          </h1>

          {/* Subtitle */}
          <p className="hero-subtitle animate-up" style={{ animationDelay: '0.6s' }}>
            Discover the pinnacle of automotive excellence with our curated collection 
            of premium vehicles. Each car embodies perfection, performance, and prestige.
          </p>

          {/* CTA Buttons */}
          <div className="hero-actions animate-up" style={{ animationDelay: '0.8s' }}>
            <a href="#inventory" className="btn btn-primary">
              <span className="btn-icon">🌟</span>
              Explore Inventory
            </a>
            <a href="#test-drive" className="btn btn-secondary">
              <span className="btn-icon">🚗</span>
              Book Test Drive
            </a>
          </div>
        </div>

        {/* Stats */}
        <div className="hero-stats animate-up" style={{ animationDelay: '1s' }}>
          <div className="stat-item">
            <div className="stat-number">500+</div>
            <div className="stat-label">Premium Vehicles</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">98%</div>
            <div className="stat-label">Customer Satisfaction</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">24/7</div>
            <div className="stat-label">Concierge Service</div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="scroll-indicator">
        <div className="scroll-line"></div>
        <div className="scroll-text">Scroll to Explore</div>
      </div>

      {/* Luxury Badge */}
      <div className="luxury-badge">
        <div className="badge-content">
          <span className="badge-icon">🏆</span>
          <span className="badge-text">Award Winning</span>
        </div>
      </div>
    </section>
  );
};

export default LuxuryHero;