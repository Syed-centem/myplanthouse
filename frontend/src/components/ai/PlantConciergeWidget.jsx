import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  Camera,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  Leaf
} from 'lucide-react';
import api, { extractErrorMessage } from '../../api/client';
import BotanicalImage from '../common/BotanicalImage';
import { useCart } from '../../context/CartContext';
import { formatINR, formatLabel } from '../../utils/format';

const QUICK_CHIPS = [
  { label: '🌱 Pick a plant for me', action: 'QUIZ' },
  { label: '🩺 Diagnose sick plant', action: 'DIAGNOSE' },
  { label: '🧭 How do I order & pay?', prompt: 'How do I order & pay?' },
  { label: '📦 Track my order', action: 'TRACK', prompt: 'Track my order' },
  { label: '🎁 Gift under ₹999', prompt: 'Suggest a gift under ₹999' }
];

export default function PlantConciergeWidget() {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quiz, setQuiz] = useState({
    sunlight: 'Bright Indirect',
    pets: 'Pet-safe needed',
    watering: 'Low maintenance (Biweekly)'
  });
  const [diagnoseImage, setDiagnoseImage] = useState('');

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I'm **MyPlantHouse AI** — your personal botanical concierge. Not sure which plant fits your room, or need help ordering? Tap a quick guide below!",
      products: [],
      navPills: [{ label: 'Build Custom Jungle Box →', to: '/bundle-builder' }],
      careSteps: []
    }
  ]);

  const sendMessage = async (text, mode = 'CHAT', imageBase64 = '') => {
    const trimmed = (text || '').trim();
    if (!trimmed && !imageBase64) return;

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: trimmed || 'Please diagnose this plant photo', image: imageBase64 }
    ]);
    setInput('');
    setDiagnoseImage('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        mode,
        imageBase64: imageBase64 || null,
        symptoms: mode === 'DIAGNOSE' ? trimmed : null
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          engine: data.engine,
          products: data.products || [],
          navPills: data.navPills || [],
          careSteps: data.careSteps || []
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: extractErrorMessage(err, 'I had a brief hiccup reaching the greenhouse—try tapping Explore Shop below!'),
          products: [],
          navPills: [{ label: 'Explore Shop →', to: '/shop' }],
          careSteps: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleChip = (chip) => {
    if (chip.action === 'QUIZ') {
      setQuizOpen(true);
      return;
    }
    if (chip.action === 'DIAGNOSE') {
      setInput('My plant has yellow leaves and brown tips—what should I do?');
      fileInputRef.current?.click();
      return;
    }
    sendMessage(chip.prompt, chip.action || 'CHAT');
  };

  const handleQuizSubmit = () => {
    setQuizOpen(false);
    const prompt = `I'm a beginner looking for an indoor plant with ${quiz.sunlight}, ${quiz.pets}, and ${quiz.watering}.`;
    sendMessage(prompt, 'QUIZ');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '');
      setDiagnoseImage(base64);
      sendMessage(input || 'Please diagnose my sick plant leaf photo and recommend treatment.', 'DIAGNOSE', base64);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="no-print">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* Floating Bottom-Right Botanical Pill */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-primary"
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 65,
            padding: '13px 20px',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          <Sparkles size={17} color="#F4B9A6" />
          Ask MyPlantHouse AI
        </button>
      )}

      {/* Expandable Concierge Drawer */}
      {open && (
        <div
          className="card"
          role="dialog"
          aria-label="MyPlantHouse AI Concierge"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            width: 'min(420px, calc(100vw - 24px))',
            height: 'min(640px, calc(100vh - 40px))',
            zIndex: 80,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-lg)',
            borderColor: 'var(--border-strong)'
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, var(--forest-deep) 0%, var(--forest) 100%)',
              color: '#fff',
              padding: '15px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'rgba(244,185,166,0.2)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Leaf size={17} color="#F4B9A6" />
              </span>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.05rem' }}>MyPlantHouse AI</div>
                <div style={{ fontSize: '0.73rem', color: 'rgba(250,248,245,0.78)' }}>Guided Shopping & Plant Doctor</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: 'rgba(255,255,255,0.14)', border: 'none', borderRadius: '50%', width: 32, height: 32, color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Close AI assistant"
            >
              <X size={16} />
            </button>
          </div>

          {/* 1-Tap Quick-Action Chips */}
          <div style={{ padding: '10px 14px', background: 'var(--sage-soft)', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6, overflowX: 'auto' }}>
            {QUICK_CHIPS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => handleChip(c)}
                className="btn btn-ghost btn-sm"
                style={{ padding: '5px 11px', fontSize: '0.75rem', flexShrink: 0 }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Interactive 3-Step Beginner Quiz inside Chat */}
          {quizOpen && (
            <div style={{ padding: 14, background: '#fff', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.86rem', color: 'var(--forest)' }}>3-Step Plant Match Quiz</strong>
                <button type="button" onClick={() => setQuizOpen(false)} style={{ background: 'none', border: 'none', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Close</button>
              </div>
              <select className="select" value={quiz.sunlight} onChange={(e) => setQuiz({ ...quiz, sunlight: e.target.value })}>
                <option value="Bright Indirect light">Light: Bright Indirect Window</option>
                <option value="Low Light shaded corner">Light: Shaded / Low Light</option>
                <option value="Full Sun balcony">Light: Sunny Balcony / Full Sun</option>
              </select>
              <select className="select" value={quiz.pets} onChange={(e) => setQuiz({ ...quiz, pets: e.target.value })}>
                <option value="Pet-safe non-toxic only">Pets: I have Cats or Dogs (Pet-Safe)</option>
                <option value="No pets at home">Pets: No Pets at Home</option>
              </select>
              <select className="select" value={quiz.watering} onChange={(e) => setQuiz({ ...quiz, watering: e.target.value })}>
                <option value="Easy biweekly drought tolerant">Watering: Busy Schedule (Minimal)</option>
                <option value="Weekly care routine">Watering: Weekly Ritual</option>
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleQuizSubmit}>
                Find My Best Matches <ArrowRight size={14} />
              </button>
            </div>
          )}

          {/* Messages Stream */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12, background: 'var(--cream)' }}>
            {messages.map((m, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>
                {m.image && (
                  <img src={m.image} alt="Uploaded plant leaf" style={{ width: 140, height: 110, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)' }} />
                )}
                <div
                  style={{
                    maxWidth: '90%',
                    padding: '10px 14px',
                    borderRadius: 14,
                    fontSize: '0.86rem',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-line',
                    background: m.role === 'user' ? 'var(--forest)' : '#fff',
                    color: m.role === 'user' ? '#fff' : 'var(--ink)',
                    border: m.role === 'user' ? 'none' : '1px solid var(--border)'
                  }}
                >
                  {m.text}
                </div>

                {/* Care Recovery Steps */}
                {m.careSteps?.length > 0 && (
                  <div className="card" style={{ padding: '10px 12px', width: '92%', background: 'var(--sage-soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {m.careSteps.map((step, i) => (
                      <div key={i} style={{ display: 'flex', gap: 7, fontSize: '0.78rem', color: 'var(--forest-deep)' }}>
                        <CheckCircle2 size={14} color="var(--forest)" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Actionable Product Mini-Cards */}
                {m.products?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '94%' }}>
                    {m.products.map((p) => (
                      <div key={p.id} className="card" style={{ padding: 9, display: 'flex', gap: 10, alignItems: 'center' }}>
                        <div style={{ width: 50, height: 58, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                          <BotanicalImage src={p.primaryImageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.83rem', color: 'var(--forest-deep)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            {formatINR(p.basePrice)} · {p.sunlight !== 'NOT_APPLICABLE' ? formatLabel(p.sunlight) : p.categoryName}
                          </div>
                          <div style={{ display: 'flex', gap: 6, marginTop: 5 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                              onClick={() => addToCart(p, p.variants?.[0] || null, 1, true)}
                            >
                              <ShoppingBag size={11} /> Add
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                              onClick={() => navigate(`/product/${p.slug}`)}
                            >
                              Open
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Navigation Pills */}
                {m.navPills?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {m.navPills.map((pill) => (
                      <button
                        key={pill.to + pill.label}
                        type="button"
                        onClick={() => navigate(pill.to)}
                        className="badge badge-sage"
                        style={{ border: '1px solid rgba(27,67,50,0.2)', padding: '5px 10px', cursor: 'pointer' }}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                Consulting MyPlantHouse botanist...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input, diagnoseImage ? 'DIAGNOSE' : 'CHAT', diagnoseImage);
            }}
            style={{ padding: 12, background: '#fff', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}
          >
            <button
              type="button"
              className="icon-btn"
              style={{ width: 38, height: 38, flexShrink: 0 }}
              onClick={() => fileInputRef.current?.click()}
              title="Upload plant leaf photo for Plant Doctor"
              aria-label="Upload leaf photo"
            >
              <Camera size={16} />
            </button>
            <input
              className="input"
              style={{ padding: '9px 12px', fontSize: '0.86rem', borderRadius: 999 }}
              placeholder="Ask about plants, care, or orders..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="icon-btn"
              disabled={loading}
              style={{ width: 38, height: 38, flexShrink: 0, background: 'var(--forest)', color: '#fff', borderColor: 'var(--forest)' }}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
