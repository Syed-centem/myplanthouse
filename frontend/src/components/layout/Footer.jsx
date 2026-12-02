import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, Truck, Sparkles } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{ background: 'var(--forest-deep)', color: 'var(--cream)', padding: '64px 0 32px', marginTop: 64 }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 36, paddingBottom: 42, borderBottom: '1px solid rgba(250,248,245,0.14)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 700, marginBottom: 14 }}>
              <Leaf size={20} color="#C86D51" />
              MyPlantHouse
            </div>
            <p style={{ fontSize: '0.9rem', color: 'rgba(250,248,245,0.75)', maxWidth: 300 }}>
              Architectural houseplants, kiln-fired terracotta vessels, and organic microbial nutrition—delivered in insulated eco-crates across India.
            </p>
          </div>

          <div>
            <h4 style={{ color: 'var(--white)', fontSize: '1rem', marginBottom: 14 }}>Botanical Catalog</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.88rem', color: 'rgba(250,248,245,0.78)' }}>
              <Link to="/shop?category=indoor-plants">Indoor Specimens</Link>
              <Link to="/shop?category=outdoor-plants">Balcony & Outdoor</Link>
              <Link to="/shop?category=ceramic-planters">Ceramic & Terracotta</Link>
              <Link to="/shop?category=potting-soil">Custom Potting Mixes</Link>
              <Link to="/shop?category=tools-kits">Heirloom Tools & Kits</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: 'var(--white)', fontSize: '1rem', marginBottom: 14 }}>Customer Care</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.88rem', color: 'rgba(250,248,245,0.78)' }}>
              <Link to="/account">Track Your Plant Crate</Link>
              <Link to="/shop?petFriendly=true">Pet-Safe Collection</Link>
              <Link to="/shop?careLevel=BEGINNER">Beginner Plant Guide</Link>
              <Link to="/checkout">Shipping & Live-Arrival Promise</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: 'var(--white)', fontSize: '1rem', marginBottom: 14 }}>Our Guarantee</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.86rem', color: 'rgba(250,248,245,0.82)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ShieldCheck size={16} color="#C86D51" /> 14-Day Live-Arrival Replacement</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Truck size={16} color="#C86D51" /> Breathable Eco-Crate Transit</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Sparkles size={16} color="#C86D51" /> Peat-Free Organic Substrates</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 24, fontSize: '0.82rem', color: 'rgba(250,248,245,0.62)' }}>
          <span>© {new Date().getFullYear()} MyPlantHouse Botanical Atelier. All rights reserved.</span>
          <span>Promo Codes: GREEN20 · PLANT100 · FREESHIP</span>
        </div>
      </div>
    </footer>
  );
}
