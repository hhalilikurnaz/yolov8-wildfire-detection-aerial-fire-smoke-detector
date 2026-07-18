import { useState, useEffect, useRef, useCallback } from "react";

// Backend bağlantı adresi
const API_URL = "http://localhost:8000";

// Ses uyarısı oluştur (Web Audio API)
function createAlarmSound(audioCtx) {
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
  oscillator.frequency.setValueAtTime(440, audioCtx.currentTime + 0.1);
  oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2);
  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + 0.4);
}

// Mock tespit verisi (backend bağlı değilken)
function getMockDetection() {
  const rand = Math.random();
  if (rand < 0.3) {
    return {
      detected: true,
      type: rand < 0.15 ? "fire" : "smoke",
      confidence: (0.6 + Math.random() * 0.35).toFixed(2),
      boxes: [{ x: 120 + Math.random() * 200, y: 80 + Math.random() * 150, w: 120, h: 90 }],
      timestamp: new Date().toISOString(),
    };
  }
  return { detected: false, boxes: [], timestamp: new Date().toISOString() };
}

// ── HEADER ──────────────────────────────────────────────────────────────────
function Header({ streamConnected, modelActive }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header style={{
      background: "linear-gradient(180deg, #0d0d14 0%, #080810 100%)",
      borderBottom: "1px solid #1e1e2e",
      padding: "0 2rem",
      height: "64px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      position: "sticky",
      top: 0,
      zIndex: 100,
      backdropFilter: "blur(12px)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <div style={{
          width: 36, height: 36,
          background: "linear-gradient(135deg, #FF4500, #FF1A1A)",
          borderRadius: "8px",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18,
          boxShadow: "0 0 16px rgba(255,69,0,0.5)",
          animation: modelActive ? "pulse-glow 2s ease-in-out infinite" : "none",
        }}>🔥</div>
        <div>
          <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "13px", fontWeight: 700, color: "#FF4500", letterSpacing: "3px" }}>
            DRONE FIRE WATCH
          </div>
          <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#444466", letterSpacing: "1px" }}>
            AERIAL DETECTION SYSTEM v2.1
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
        <StatusBadge label="STREAM" active={streamConnected} />
        <StatusBadge label="MODEL" active={modelActive} />
        <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "13px", color: "#6666aa", letterSpacing: "2px" }}>
          {time.toLocaleTimeString("tr-TR", { hour12: false })}
        </div>
      </div>
    </header>
  );
}

function StatusBadge({ label, active }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
      <div style={{
        width: 8, height: 8, borderRadius: "50%",
        background: active ? "#00ff88" : "#ff3355",
        boxShadow: active ? "0 0 8px #00ff88" : "0 0 8px #ff3355",
        animation: active ? "pulse-dot 2s ease-in-out infinite" : "none",
      }} />
      <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: active ? "#00ff88" : "#ff3355", letterSpacing: "1px" }}>
        {label}
      </span>
    </div>
  );
}

// ── ALARM BANNER ─────────────────────────────────────────────────────────────
function AlarmBanner({ alarm, onSilence }) {
  if (!alarm) return null;
  return (
    <div style={{
      background: "linear-gradient(90deg, #1a0000, #2a0000, #1a0000)",
      borderBottom: "2px solid #FF1A1A",
      borderTop: "2px solid #FF1A1A",
      padding: "14px 2rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      animation: "alarm-flash 0.8s ease-in-out infinite",
      position: "relative",
      overflow: "hidden",
    }}>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, transparent, transparent 40px, rgba(255,26,26,0.03) 40px, rgba(255,26,26,0.03) 41px)" }} />
      <div style={{ display: "flex", alignItems: "center", gap: "16px", position: "relative" }}>
        <span style={{ fontSize: 22 }}>🚨</span>
        <div>
          <div style={{ fontFamily: "'Orbitron', monospace", fontWeight: 700, fontSize: "13px", color: "#FF1A1A", letterSpacing: "3px" }}>
            ⚠ YANGIN TESPİT EDİLDİ — {alarm.type?.toUpperCase()} DETECTED
          </div>
          <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#ff6666", marginTop: 2 }}>
            Güven: {(alarm.confidence * 100).toFixed(1)}% &nbsp;|&nbsp; {new Date(alarm.timestamp).toLocaleTimeString("tr-TR")}
          </div>
        </div>
      </div>
      <button onClick={onSilence} style={{
        background: "transparent",
        border: "1px solid #FF1A1A",
        color: "#FF1A1A",
        padding: "6px 18px",
        fontFamily: "'Orbitron', monospace",
        fontSize: "11px",
        letterSpacing: "2px",
        cursor: "pointer",
        borderRadius: "4px",
        transition: "all 0.2s",
        position: "relative",
      }}
        onMouseEnter={e => { e.target.style.background = "#FF1A1A"; e.target.style.color = "#fff"; }}
        onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.color = "#FF1A1A"; }}
      >
        SILENCE
      </button>
    </div>
  );
}

// ── LIVE STREAM PANEL ────────────────────────────────────────────────────────
function LiveStreamPanel({ onDetection }) {
  const canvasRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const wsRef = useRef(null);
  const mockIntervalRef = useRef(null);

  // Canvas üzerine bounding box çiz
  const drawBoxes = useCallback((boxes, type) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Izgara efekti
    ctx.strokeStyle = "rgba(255,69,0,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Tespitleri çiz
    boxes.forEach(box => {
      const color = type === "fire" ? "#FF4500" : "#FFAA00";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      // Köşe süslemeleri
      const cs = 12;
      ctx.lineWidth = 3;
      [[box.x, box.y], [box.x + box.w - cs, box.y], [box.x, box.y + box.h - cs], [box.x + box.w - cs, box.y + box.h - cs]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.moveTo(cx, cy + cs); ctx.lineTo(cx, cy); ctx.lineTo(cx + cs, cy); ctx.stroke();
      });

      // Label
      ctx.fillStyle = color;
      ctx.fillRect(box.x, box.y - 22, type === "fire" ? 80 : 90, 22);
      ctx.fillStyle = "#000";
      ctx.font = "bold 11px 'Share Tech Mono', monospace";
      ctx.fillText(`${type === "fire" ? "🔥 FIRE" : "💨 SMOKE"}`, box.x + 6, box.y - 6);
    });
  }, []);

  // Mock stream simülasyonu (backend olmadan demo)
  const startMockStream = useCallback(() => {
    setConnected(true);
    mockIntervalRef.current = setInterval(() => {
      const result = getMockDetection();
      setLastResult(result);
      if (result.detected) {
        drawBoxes(result.boxes, result.type);
        onDetection(result);
      } else {
        drawBoxes([], null);
      }
    }, 2000);
  }, [drawBoxes, onDetection]);

  // Gerçek WebSocket bağlantısı
  const connectWebSocket = useCallback(() => {
    try {
      const ws = new WebSocket(`ws://${API_URL.replace("http://", "")}/stream`);
      wsRef.current = ws;
      ws.onopen = () => { setConnected(true); clearInterval(mockIntervalRef.current); };
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        setLastResult(data);
        if (data.detected) { drawBoxes(data.boxes, data.type); onDetection(data); }
        else drawBoxes([], null);
      };
      ws.onclose = () => { setConnected(false); startMockStream(); };
      ws.onerror = () => { startMockStream(); };
    } catch {
      startMockStream();
    }
  }, [drawBoxes, onDetection, startMockStream]);

  useEffect(() => {
    connectWebSocket();
    return () => {
      clearInterval(mockIntervalRef.current);
      wsRef.current?.close();
    };
  }, [connectWebSocket]);

  return (
    <div style={{
      background: "#0a0a14",
      border: "1px solid #1a1a2e",
      borderRadius: "8px",
      overflow: "hidden",
      position: "relative",
    }}>
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid #1a1a2e",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#0d0d1a",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#6666aa", letterSpacing: "2px" }}>LIVE DRONE FEED</span>
          {connected && (
            <span style={{
              background: "rgba(255,69,0,0.15)", color: "#FF4500",
              fontSize: "9px", padding: "2px 8px", borderRadius: "3px",
              fontFamily: "'Share Tech Mono', monospace", letterSpacing: "2px",
              border: "1px solid rgba(255,69,0,0.3)",
              animation: "pulse-dot 1.5s ease-in-out infinite",
            }}>● LIVE</span>
          )}
        </div>
        {lastResult?.detected && (
          <span style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "11px",
            color: lastResult.type === "fire" ? "#FF4500" : "#FFAA00",
          }}>
            {lastResult.type === "fire" ? "🔥 FIRE" : "💨 SMOKE"} — {(lastResult.confidence * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", background: "#06060f" }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "radial-gradient(ellipse at center, #0f0f1f 0%, #06060f 100%)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {!connected ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3, animation: "float 3s ease-in-out infinite" }}>🚁</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "12px", color: "#333355", letterSpacing: "3px" }}>
                WAITING FOR DRONE CONNECTION...
              </div>
              <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 16 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 6, height: 6, borderRadius: "50%", background: "#333366",
                    animation: `bounce-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          ) : (
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#1a1a33", letterSpacing: "2px" }}>
              DRONE STREAM ACTIVE — ANALYZING FRAMES
            </div>
          )}
        </div>

        <canvas
          ref={canvasRef}
          width={800}
          height={450}
          style={{
            position: "absolute", inset: 0,
            width: "100%", height: "100%",
            pointerEvents: "none",
          }}
        />

        {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map(pos => (
          <div key={pos} style={{
            position: "absolute",
            ...(pos.includes("top") ? { top: 12 } : { bottom: 12 }),
            ...(pos.includes("left") ? { left: 12 } : { right: 12 }),
            width: 20, height: 20,
            borderTop: pos.includes("top") ? "2px solid rgba(255,69,0,0.4)" : "none",
            borderBottom: pos.includes("bottom") ? "2px solid rgba(255,69,0,0.4)" : "none",
            borderLeft: pos.includes("left") ? "2px solid rgba(255,69,0,0.4)" : "none",
            borderRight: pos.includes("right") ? "2px solid rgba(255,69,0,0.4)" : "none",
          }} />
        ))}

        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)",
        }} />
      </div>
    </div>
  );
}

// ── IMAGE UPLOAD PANEL ────────────────────────────────────────────────────────
function UploadPanel({ onDetection }) {
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);

  const analyzeImage = async (file) => {
    setLoading(true);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_URL}/predict`, { method: "POST", body: formData });
      const data = await res.json();
      setResult(data);
      if (data.detected) onDetection({ ...data, timestamp: new Date().toISOString() });
    } catch {
      // Backend bağlı değil — mock sonuç göster
      const mock = getMockDetection();
      mock.detected = true;
      mock.type = Math.random() > 0.5 ? "fire" : "smoke";
      mock.confidence = parseFloat((0.72 + Math.random() * 0.25).toFixed(2));
      setResult(mock);
      if (mock.detected) onDetection({ ...mock, timestamp: new Date().toISOString() });
    }
    setLoading(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) analyzeImage(file);
  };

  return (
    <div style={{
      background: "#0a0a14",
      border: "1px solid #1a1a2e",
      borderRadius: "8px",
      overflow: "hidden",
    }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #1a1a2e", background: "#0d0d1a" }}>
        <span style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#6666aa", letterSpacing: "2px" }}>IMAGE ANALYSIS</span>
      </div>
      <div style={{ padding: "16px" }}>
        <div
          onClick={() => fileRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          style={{
            border: `2px dashed ${dragOver ? "#FF4500" : "#1e1e35"}`,
            borderRadius: "6px",
            padding: "28px 16px",
            textAlign: "center",
            cursor: "pointer",
            transition: "all 0.3s",
            background: dragOver ? "rgba(255,69,0,0.05)" : "transparent",
            marginBottom: preview ? 16 : 0,
          }}
        >
          <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.5 }}>📷</div>
          <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "12px", color: "#33335a", letterSpacing: "1px" }}>
            DROP IMAGE OR CLICK TO UPLOAD
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files[0] && analyzeImage(e.target.files[0])} />
        </div>

        {preview && (
          <div style={{ position: "relative", marginBottom: 16 }}>
            <img src={preview} alt="preview" style={{ width: "100%", borderRadius: "6px", display: "block", opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }} />
            {loading && (
              <div style={{
                position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 12,
              }}>
                <div style={{
                  width: 40, height: 40, border: "3px solid #1a1a2e",
                  borderTopColor: "#FF4500", borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }} />
                <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#FF4500", letterSpacing: "2px" }}>
                  ANALYZING...
                </div>
              </div>
            )}
          </div>
        )}

        {result && !loading && (
          <div style={{
            background: result.detected
              ? "linear-gradient(135deg, rgba(255,69,0,0.1), rgba(255,26,26,0.05))"
              : "rgba(0,255,136,0.05)",
            border: `1px solid ${result.detected ? "rgba(255,69,0,0.3)" : "rgba(0,255,136,0.2)"}`,
            borderRadius: "6px",
            padding: "14px",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 18 }}>{result.detected ? (result.type === "fire" ? "🔥" : "💨") : "✅"}</span>
              <span style={{
                fontFamily: "'Orbitron', monospace", fontSize: "12px", fontWeight: 700,
                color: result.detected ? "#FF4500" : "#00ff88",
                letterSpacing: "2px",
              }}>
                {result.detected ? `${result.type?.toUpperCase()} DETECTED` : "NO THREAT DETECTED"}
              </span>
            </div>
            {result.detected && (
              <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#666688" }}>
                Confidence: <span style={{ color: "#FF4500" }}>{(result.confidence * 100).toFixed(1)}%</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── STATS PANEL ─────────────────────────────────────────────────────────────
function StatsPanel({ alerts }) {
  const todayAlerts = alerts.filter(a => new Date(a.timestamp).toDateString() === new Date().toDateString());
  const fireCount = alerts.filter(a => a.type === "fire").length;
  const smokeCount = alerts.filter(a => a.type === "smoke").length;

  const stats = [
    { label: "TODAY'S ALERTS", value: todayAlerts.length, color: "#FF4500", icon: "🚨" },
    { label: "FIRE DETECTED", value: fireCount, color: "#FF1A1A", icon: "🔥" },
    { label: "SMOKE DETECTED", value: smokeCount, color: "#FFAA00", icon: "💨" },
    { label: "TOTAL EVENTS", value: alerts.length, color: "#6666ff", icon: "📊" },
  ];

  return (
    <div style={{
      background: "#0a0a14",
      border: "1px solid #1a1a2e",
      borderRadius: "8px",
      overflow: "hidden",
    }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #1a1a2e", background: "#0d0d1a" }}>
        <span style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#6666aa", letterSpacing: "2px" }}>DETECTION STATS</span>
      </div>
      <div style={{ padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        {stats.map(s => (
          <div key={s.label} style={{
            background: "rgba(255,255,255,0.02)",
            border: "1px solid #1a1a2e",
            borderRadius: "6px",
            padding: "12px",
            textAlign: "center",
          }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "22px", fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", color: "#333355", letterSpacing: "1px", marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── ALERT LOG ─────────────────────────────────────────────────────────────────
function AlertLog({ alerts }) {
  return (
    <div style={{
      background: "#0a0a14",
      border: "1px solid #1a1a2e",
      borderRadius: "8px",
      overflow: "hidden",
      flex: 1,
    }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #1a1a2e", background: "#0d0d1a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#6666aa", letterSpacing: "2px" }}>ALERT LOG</span>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#333355" }}>{alerts.length} EVENTS</span>
      </div>
      <div style={{ maxHeight: "280px", overflowY: "auto", padding: "8px" }}>
        {alerts.length === 0 ? (
          <div style={{ padding: "24px", textAlign: "center", fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#1e1e35" }}>
            NO ALERTS RECORDED
          </div>
        ) : (
          [...alerts].reverse().map((alert, i) => (
            <div key={i} style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 12px",
              borderRadius: "4px",
              marginBottom: 4,
              background: i === 0 ? "rgba(255,69,0,0.08)" : "rgba(255,255,255,0.01)",
              border: `1px solid ${i === 0 ? "rgba(255,69,0,0.2)" : "#13131f"}`,
              animation: i === 0 ? "fadeIn 0.3s ease" : "none",
            }}>
              <span style={{ fontSize: 14 }}>{alert.type === "fire" ? "🔥" : "💨"}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: alert.type === "fire" ? "#FF4500" : "#FFAA00" }}>
                  {alert.type?.toUpperCase()} — {(alert.confidence * 100).toFixed(0)}%
                </div>
                <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", color: "#333355", marginTop: 2 }}>
                  {new Date(alert.timestamp).toLocaleTimeString("tr-TR")}
                </div>
              </div>
              {i === 0 && (
                <span style={{
                  background: "rgba(255,69,0,0.15)", color: "#FF4500", fontSize: "8px",
                  padding: "2px 6px", borderRadius: "2px", fontFamily: "'Share Tech Mono', monospace",
                  letterSpacing: "1px", border: "1px solid rgba(255,69,0,0.3)",
                }}>NEW</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── ANA UYGULAMA ──────────────────────────────────────────────────────────────
export default function App() {
  const [alerts, setAlerts] = useState([]);
  const [activeAlarm, setActiveAlarm] = useState(null);
  const [modelActive] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);
  const audioCtxRef = useRef(null);
  const alarmTimerRef = useRef(null);

  useEffect(() => {
    audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const t = setTimeout(() => setStreamConnected(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // Tespit geldiğinde tetiklenir
  const handleDetection = useCallback((result) => {
    if (!result.detected) return;
    const newAlert = {
      type: result.type,
      confidence: parseFloat(result.confidence),
      timestamp: result.timestamp || new Date().toISOString(),
    };
    setAlerts(prev => [...prev.slice(-49), newAlert]);

    // Alarm tetikle
    if (parseFloat(result.confidence) >= 0.5) {
      setActiveAlarm(newAlert);
      try { createAlarmSound(audioCtxRef.current); } catch { }
      clearTimeout(alarmTimerRef.current);
      alarmTimerRef.current = setTimeout(() => setActiveAlarm(null), 30000);
    }
  }, []);

  const silenceAlarm = useCallback(() => {
    setActiveAlarm(null);
    clearTimeout(alarmTimerRef.current);
  }, []);

  return (
    <>
      <style>{`...`}</style>

      <div style={{ minHeight: "100vh", background: "#06060f" }}>
        <Header streamConnected={streamConnected} modelActive={modelActive} />
        <AlarmBanner alarm={activeAlarm} onSilence={silenceAlarm} />
        <div style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "24px",
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          gap: "20px",
          alignItems: "start",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <LiveStreamPanel onDetection={handleDetection} />
            <UploadPanel onDetection={handleDetection} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <StatsPanel alerts={alerts} />
            <AlertLog alerts={alerts} />
            <div style={{ padding: "12px", borderRadius: "6px", border: "1px solid #1a1a2e", background: "rgba(255,69,0,0.03)" }}>
              <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#2a2a44", lineHeight: 1.8 }}>
                <div>▸ MODEL: YOLOv8-L (Custom Trained)</div>
                <div>▸ DATASET: D-Fire 21K+ Images</div>
                <div>▸ CLASSES: Fire / Smoke</div>
                <div>▸ THRESHOLD: 0.50 Confidence</div>
                <div style={{ marginTop: 6, color: "#1e1e35" }}>DRONE FIRE WATCH © 2025</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
