# Smart Home IoT Dashboard

Software-only smart home system built with **Velxio** (simulation) and **Blynk**
(cloud + dashboard), plus a **React + Vite** web app that reads the same Blynk
datastreams live through the Blynk HTTP API.

Internet of Things (CSE-6507) · Section G · BSCS 7th Semester, Lahore Garrison University
Submitted to: Sir Bilal Ahmad Baig

**Team:** Hafiz Muhammad Hamza Khalid · Muneeb Maroof

![System architecture](figures/architecture.png)

## How it works

```
Velxio (virtual ESP32 + DHT11 + LDR + PIR)
        │  readings every 2 s
        ▼
Blynk Cloud (datastreams V0–V6, high-temp event, history)
        │
        ├── Blynk web dashboard + mobile app (gauges, switches, chart)
        └── React web app in webapp/ (live rooms, switches, temp chart)
```

Three rooms — Living Room, Bedroom, Kitchen — one Blynk template, three devices.
No physical hardware: the 2-person team rule for this course is software only.

## Features

- Live temperature, humidity, light level and motion per room (2-second updates)
- Device control: light, fan and door lock from Blynk dashboard, app, or the React web app
- Automation rules enforced in the sketch:
  - Fan ON automatically above 30 °C
  - Light ON automatically when light level is low (< 800 of 0–4095)
  - High-temperature alert event above 35 °C (Blynk notification)
- History graphs (Blynk chart) and a daily usage report with estimated PKR cost
  (light 12 W, fan 75 W, tariff PKR 55/unit — calculated from simulated on-time)

## Datastreams

| Pin | Name | Direction |
|-----|------|-----------|
| V0 | Temperature (°C) | device → cloud |
| V1 | Humidity (%) | device → cloud |
| V2 | Light level (0–4095) | device → cloud |
| V3 | Light switch | cloud → device |
| V4 | Fan switch | cloud → device |
| V5 | Door lock | cloud → device |
| V6 | Motion (PIR) | device → cloud |
| Event | `high_temp` (> 35 °C) | alert |

## Repository layout

```
sketch/SmartHome_Blynk.ino   ESP32 Arduino sketch (one per room, change token + room name)
webapp/                      React + Vite live dashboard (Blynk HTTP API)
docs/SETUP_GUIDE.md          Blynk template + Velxio wiring step by step
docs/DEMO_AND_VIVA.md        Demo flow and viva Q&A
figures/architecture.png     System architecture diagram
```

## Run the web app

```bash
cd webapp
npm install
npm run dev
```

Open the local URL, click **Device tokens**, and paste each room's Blynk Auth
Token once. Tokens are stored only in your browser's localStorage and are sent
only to Blynk's API — they are never committed to this repo.

Production build: `npm run build` (output in `webapp/dist/`).

## Run the simulation

1. Create the Blynk template, datastreams, event, dashboard and three devices
   (exact steps in `docs/SETUP_GUIDE.md`).
2. In Velxio, add a virtual ESP32 with DHT11 (GPIO 4), LDR (GPIO 34),
   PIR (GPIO 27), light LED/relay (GPIO 2), fan LED/relay (GPIO 5),
   door-lock LED (GPIO 18).
3. Paste `sketch/SmartHome_Blynk.ino`, set the template ID, room Auth Token
   and room name in the top block, and run. Repeat per room.

The sketch ships with `SIMULATE_SENSORS 1` (realistic drifting values:
24–36 °C, 45–70 % humidity) so the demo works even without perfect virtual
wiring; set it to `0` to read the actual Velxio sensor parts.

## Tech stack

Velxio · Blynk Cloud · Arduino C++ (BlynkSimpleEsp32) · React · Vite · Blynk HTTP API

## License

MIT — see `LICENSE`.
