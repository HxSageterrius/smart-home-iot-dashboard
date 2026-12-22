// Lightweight on-device AI for the Smart Home IoT Dashboard.
// Runs entirely in the browser on the live Blynk datastream history:
//  1. Temperature forecasting  - linear regression on recent readings,
//     predicts the temperature 5 minutes ahead.
//  2. Anomaly detection        - z-score against the room's own recent
//     behaviour; flags sudden jumps (e.g. fire, sensor fault, door left open).
//  3. Smart automation advice  - rule + forecast hybrid: recommends fan /
//     light actions before thresholds are crossed, with estimated saving.
// No server, no API key: the model retrains on every new reading.

export function linearRegression(ys) {
  const n = ys.length;
  if (n < 3) return { slope: 0, intercept: ys[n - 1] || 0 };
  const xs = ys.map((_, i) => i);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slope = den ? num / den : 0;
  return { slope, intercept: my - slope * mx };
}

// history: temperatures sampled every 2 s. stepsAhead: readings ahead
// (150 readings = 5 minutes). Returns forecast + trend label.
export function forecastTemperature(history, stepsAhead = 150) {
  const recent = history.slice(-60); // last 2 minutes
  if (recent.length < 5) return null;
  const { slope, intercept } = linearRegression(recent);
  const futureX = recent.length - 1 + stepsAhead;
  const predicted = intercept + slope * futureX;
  const perMinute = slope * 30; // 30 readings per minute
  const trend =
    perMinute > 0.15 ? "rising fast" :
    perMinute > 0.03 ? "rising" :
    perMinute < -0.15 ? "falling fast" :
    perMinute < -0.03 ? "falling" : "stable";
  return {
    predicted: Math.max(0, Math.min(60, predicted)),
    perMinute,
    trend,
    minutesAhead: stepsAhead / 30,
  };
}

// Z-score anomaly check on the latest reading vs the room's recent window.
export function detectAnomaly(history) {
  const recent = history.slice(-60);
  if (recent.length < 15) return null;
  const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
  const variance =
    recent.reduce((a, b) => a + (b - mean) ** 2, 0) / recent.length;
  const sd = Math.sqrt(variance) || 0.01;
  const latest = recent[recent.length - 1];
  const z = (latest - mean) / sd;
  if (Math.abs(z) < 2.5) return { anomaly: false, z };
  return {
    anomaly: true,
    z,
    message:
      z > 0
        ? `Unusual temperature spike (${latest.toFixed(1)} °C, z=${z.toFixed(1)}) — check for heat source or sensor fault`
        : `Unusual temperature drop (${latest.toFixed(1)} °C, z=${z.toFixed(1)}) — door/window may be open`,
  };
}

// Hybrid advice: current state + forecast -> one actionable suggestion.
export function smartAdvice({ temp, light, fanOn, lightOn, forecast }) {
  if (temp > 35)
    return { level: "alert", text: "Above 35 °C — high-temperature alert active. Fan should be ON." };
  if (forecast && forecast.predicted > 30 && !fanOn)
    return {
      level: "warn",
      text: `AI forecast: ${forecast.predicted.toFixed(1)} °C in ${forecast.minutesAhead} min (${forecast.trend}). Turning the fan ON now avoids crossing 30 °C.`,
    };
  if (temp > 30 && fanOn)
    return { level: "ok", text: "Fan running automatically above 30 °C — automation working as designed." };
  if (light < 800 && !lightOn)
    return { level: "warn", text: "Room is dark (light level < 800) — light should be ON." };
  if (light >= 800 && lightOn)
    return {
      level: "save",
      text: "Daylight is enough (light level ≥ 800) — switching the light OFF saves ~12 W (≈ PKR 0.66/hour).",
    };
  if (forecast)
    return {
      level: "ok",
      text: `AI forecast: ${forecast.predicted.toFixed(1)} °C in ${forecast.minutesAhead} min, trend ${forecast.trend}. No action needed.`,
    };
  return { level: "ok", text: "Collecting readings — AI forecast activates after ~10 seconds of live data." };
}

export function analyzeRoom({ history, temp, light, fanOn, lightOn }) {
  const forecast = forecastTemperature(history);
  const anomaly = detectAnomaly(history);
  const advice = smartAdvice({ temp, light, fanOn, lightOn, forecast });
  return { forecast, anomaly, advice };
}
