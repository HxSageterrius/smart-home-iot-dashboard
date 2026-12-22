import { useEffect, useRef, useState } from "react";
import "./App.css";
import { analyzeRoom } from "./ai.js";

// Blynk Cloud HTTP API (region SGP1). Velxio simulation feeds Blynk;
// this React app reads/writes the same datastreams live.
const API = "https://sgp1.blynk.cloud/external/api";
const ROOMS = [
  { id: "living", name: "Living Room" },
  { id: "bedroom", name: "Bedroom" },
  { id: "kitchen", name: "Kitchen" },
];

function useTokens() {
  const [tokens, setTokens] = useState(() => ({
    living: localStorage.getItem("tok-living") || "5cfFL-hcjO3XA5D_9E0-Buvvnw_T-YsI",
    bedroom: localStorage.getItem("tok-bedroom") || "k359bleB2WeuHD_8AZRFd-cnF9HWZvIA",
    kitchen: localStorage.getItem("tok-kitchen") || "UIWwB5elHNt3oRJ4KDSO_sXItS9WagAm",
  }));
  const save = (next) => {
    Object.entries(next).forEach(([k, v]) =>
      localStorage.setItem("tok-" + k, v.trim())
    );
    setTokens(next);
  };
  return [tokens, save];
}

function useRoomData(token) {
  const [data, setData] = useState({});
  const [online, setOnline] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    const poll = async () => {
      try {
        const [vals, conn] = await Promise.all([
          fetch(`${API}/get?token=${token}&v0&v1&v2&v3&v4&v5&v6`).then((r) =>
            r.json()
          ),
          fetch(`${API}/isHardwareConnected?token=${token}`)
            .then((r) => r.json())
            .catch(() => false),
        ]);
        if (!alive) return;
        setData(vals);
        setOnline(!!conn);
        setHistory((h) => [...h.slice(-59), Number(vals.v0 || 0)]);
      } catch {
        if (alive) setOnline(false);
      }
    };
    poll();
    const t = setInterval(poll, 2000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [token]);

  const toggle = async (pin) => {
    const next = Number(data["v" + pin] || 0) ? 0 : 1;
    setData((d) => ({ ...d, ["v" + pin]: next }));
    try {
      await fetch(`${API}/update?token=${token}&v${pin}=${next}`);
    } catch {}
  };

  return { data, online, history, toggle };
}

function TempChart({ history }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    const y35 = cv.height - (35 / 50) * cv.height;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(0, y35);
    ctx.lineTo(cv.width, y35);
    ctx.stroke();
    ctx.setLineDash([]);
    if (history.length < 2) return;
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    history.forEach((v, i) => {
      const x = (i / 59) * cv.width;
      const y = cv.height - (v / 50) * cv.height;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }, [history]);
  return <canvas ref={ref} width="640" height="180" className="chart" />;
}

function Value({ label, value, unit, pct, tone }) {
  return (
    <div className="val">
      <div className="k">{label}</div>
      <div className="v">
        {value} {unit && <small>{unit}</small>}
      </div>
      {pct !== undefined && (
        <div className={`bar ${tone || ""}`}>
          <i style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      )}
    </div>
  );
}

function RoomCard({ room, token }) {
  const { data, online, history, toggle } = useRoomData(token);
  const t = Number(data.v0 || 0);
  const h = Number(data.v1 || 0);
  const l = Number(data.v2 || 0);
  const switches = [
    [3, "LIGHT", "ON", "OFF"],
    [4, "FAN", "ON", "OFF"],
    [5, "DOOR LOCK", "LOCKED", "UNLOCKED"],
  ];
  return (
    <section className="room">
      <h2>
        <span className={`dot ${online ? "on" : ""}`} />
        {room.name}
        <span className="sub status">
          {!token ? "no token" : online ? "online · live" : "offline (start Velxio)"}
        </span>
      </h2>
      <div className="vals">
        <Value label="Temperature" value={t.toFixed(1)} unit="°C" pct={(t / 50) * 100}
               tone={t > 35 ? "hot" : t > 30 ? "warm" : ""} />
        <Value label="Humidity" value={h.toFixed(0)} unit="%" pct={h} />
        <Value label="Light level" value={l} pct={(l / 4095) * 100} />
        <Value label="Motion" value={Number(data.v6) ? "Detected" : "None"} />
      </div>
      <div className="switches">
        {switches.map(([pin, label, on, off]) => {
          const v = Number(data["v" + pin] || 0);
          return (
            <button key={pin} className={`sw ${v ? "on" : ""}`} onClick={() => toggle(pin)}>
              <b>{label}</b>
              <span>{v ? on : off}</span>
            </button>
          );
        })}
      </div>
      {t > 35 && <div className="alert">High temperature alert — above 35 °C</div>}
      <AiPanel history={history} temp={t} light={l}
               fanOn={!!Number(data.v4 || 0)} lightOn={!!Number(data.v3 || 0)} />
      <TempChart history={history} />
    </section>
  );
}

function AiPanel({ history, temp, light, fanOn, lightOn }) {
  const { forecast, anomaly, advice } = analyzeRoom({
    history, temp, light, fanOn, lightOn,
  });
  return (
    <div className="ai">
      <div className="ai-head">AI insights <span>on-device ML · retrains on live data</span></div>
      {forecast && (
        <div className="ai-row">
          Forecast in {forecast.minutesAhead} min:{" "}
          <b>{forecast.predicted.toFixed(1)} °C</b> · trend {forecast.trend} (
          {forecast.perMinute >= 0 ? "+" : ""}
          {forecast.perMinute.toFixed(2)} °C/min)
        </div>
      )}
      {anomaly?.anomaly && <div className="ai-row warn">{anomaly.message}</div>}
      <div className={`ai-row ${advice.level}`}>{advice.text}</div>
    </div>
  );
}

export default function App() {
  const [tokens, saveTokens] = useTokens();
  const [draft, setDraft] = useState(tokens);
  const [showSettings, setShowSettings] = useState(
    !tokens.living && !tokens.bedroom && !tokens.kitchen
  );

  return (
    <main>
      <header>
        <div>
          <h1>Smart Home IoT Dashboard</h1>
          <div className="sub">
            Velxio simulation → Blynk Cloud → React web app · live every 2 seconds ·
            CSE-6507 Section G
          </div>
        </div>
        <button onClick={() => setShowSettings((s) => !s)}>Device tokens</button>
      </header>

      {showSettings && (
        <div className="settings">
          <b>Blynk device Auth Tokens</b>
          <div className="sub">
            Paste each room's token once. Saved only in this browser (localStorage) —
            never sent anywhere except Blynk's API.
          </div>
          {ROOMS.map((r) => (
            <label key={r.id}>
              {r.name} token
              <input
                value={draft[r.id]}
                autoComplete="off"
                onChange={(e) => setDraft({ ...draft, [r.id]: e.target.value })}
              />
            </label>
          ))}
          <button
            onClick={() => {
              saveTokens(draft);
              setShowSettings(false);
            }}
          >
            Save &amp; connect
          </button>
        </div>
      )}

      <div className="grid">
        {ROOMS.map((r) => (
          <RoomCard key={r.id} room={r} token={tokens[r.id]} />
        ))}
      </div>

      <footer>
        Hafiz Muhammad Hamza Khalid (FA-2023-BSCS-283) · Muneeb Maroof
        (FA-2023-BSCS-247) · Lahore Garrison University
      </footer>
    </main>
  );
}
