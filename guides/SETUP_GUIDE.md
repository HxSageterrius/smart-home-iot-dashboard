# Smart Home IoT Dashboard — Setup Guide (Velxio + Blynk)

Internet of Things (CSE-6507) · Section G · BSCS 7th Semester, Lahore Garrison University
Hafiz Muhammad Hamza Khalid (FA-2023-BSCS-283) · Muneeb Maroof (FA-2023-BSCS-247)
Submitted to: Sir Bilal Ahmad Baig

Software only. Two platforms only: **Velxio** (simulation) and **Blynk** (cloud + dashboard).

---

## Part A — Blynk Console (do this first, ~10 minutes)

1. Go to **blynk.cloud** and sign in (same account as Lab 10).
2. **Templates → New Template**
   - Name: `Smart Home IoT Dashboard`
   - Hardware: **ESP32** · Connection: **WiFi**
3. Open the template → **Datastreams → New Datastream → Virtual Pin**, create:

   | Pin | Name | Type | Min | Max | Unit / notes |
   |-----|------|------|-----|-----|--------------|
   | V0 | Temperature | Double | 0 | 50 | °C, 1 decimal, history ON |
   | V1 | Humidity | Double | 0 | 100 | %, history ON |
   | V2 | Light Level | Integer | 0 | 4095 | history ON |
   | V3 | Light Switch | Integer | 0 | 1 | control |
   | V4 | Fan Switch | Integer | 0 | 1 | control |
   | V5 | Door Lock | Integer | 0 | 1 | control |
   | V6 | Motion | Integer | 0 | 1 | PIR status |

4. **Events → New Event**
   - Name: `High Temperature` · Code: `high_temp` · Type: Warning/Critical
   - Enable notifications (app push / email) if offered.
5. **Web Dashboard** tab → add widgets, bind each to its datastream:
   - Gauge/Value: V0 Temperature, V1 Humidity, V2 Light Level
   - Switch: V3 Light, V4 Fan, V5 Door Lock
   - SuperChart: V0 + V1 (temperature & humidity history)
   - Save.
6. **Automations** (optional, mirrors the sketch rules — the sketch already enforces them):
   - If V0 > 30 → set V4 = 1 (fan ON)
   - If V2 < 800 → set V3 = 1 (light ON)
7. **Devices → New Device → From template** → create three devices:
   `Living Room`, `Bedroom`, `Kitchen`.
   For each device open **Device Info** and copy: **Template ID, Template Name, Auth Token**.

## Part B — Velxio circuit (one per room, ~10 minutes each)

1. Open **velxio** (same site as the Sensors Lab) → new project → add **ESP32**.
2. Add parts and wire:

   | Part | ESP32 pin | Notes |
   |------|-----------|-------|
   | DHT11 data | GPIO 4 | temperature + humidity |
   | LDR (analog out) | GPIO 34 | light level 0–4095 |
   | PIR out | GPIO 27 | motion |
   | LED / relay (light) | GPIO 2 | room light |
   | LED / relay (fan) | GPIO 5 | room fan |
   | LED / servo (door lock) | GPIO 18 | HIGH = locked |
   | All parts GND | GND | common ground |
   | DHT11/PIR VCC | 3V3 | |

3. Paste the sketch `SmartHome_Blynk.ino` into the Velxio code editor.
4. Change only the top block for this room (Template ID, Template Name, Auth Token, ROOM_NAME).
5. Run the simulation. Serial Monitor should print every 2 seconds:
   `[Living Room] Temp 28.4 C | Hum 61% | Light 1240 | Motion 0`
6. Repeat for Bedroom and Kitchen (three Velxio projects/tabs, or run one room live and show the other two devices in Blynk).

**Demo-safe note:** the sketch ships with `SIMULATE_SENSORS 1` — realistic drifting values
(temp 24–36 °C, humidity 45–70 %) are generated in code, so the demo works even if a
virtual sensor part is not wired perfectly. Set it to `0` to read the actual Velxio
DHT11/LDR/PIR parts. Both modes use the same datastreams and rules.

## Part C — Verify before the presentation (5 minutes)

- [ ] Blynk device shows **Online** (green) for the room you will demo.
- [ ] Dashboard values change every ~2 seconds and match the Velxio Serial Monitor.
- [ ] Press **Light/Fan switch** in Blynk → Velxio LED/relay changes within ~2 seconds.
- [ ] Raise temperature above 30 °C (simulated drift or DHT11 control) → fan turns ON by itself.
- [ ] Raise above 35 °C → **High Temperature** event appears in Blynk (Alerts/notifications).
- [ ] SuperChart shows the temperature/humidity line building up.
- [ ] Door Lock switch toggles the lock LED.
- [ ] Backup: screenshots of dashboard + Serial Monitor saved on the laptop, in case classroom Wi-Fi fails.

## Daily report

The sketch tracks light/fan on-time and prints a report line every minute:
`[Living Room] Daily report: light 42.0 min, fan 95.0 min, 0.127 units, est. PKR 7.01`
Rated watts: light 12 W, fan 75 W. Tariff estimate: PKR 55/unit (editable in the sketch,
`PKR_PER_UNIT`). Energy = watts × hours ÷ 1000 = units (kWh), as in the proposal
(simulated on-time, no meter hardware).
