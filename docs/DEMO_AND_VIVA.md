# Demo Script + Viva Prep — Smart Home IoT Dashboard

Presentation: Wed 23 Dec 2026 · Sir Bilal Ahmad Baig
Hafiz (FA-2023-BSCS-283) presents slides 2–6 · Muneeb (FA-2023-BSCS-247) presents 7–11 · both open/close.

## Before you walk in (checklist)

- Laptop charged, charger in bag. Phone hotspot as Wi-Fi backup.
- Tabs open in this order: (1) Slides, (2) Velxio simulation (Living Room, already running),
  (3) Blynk Console dashboard (Living Room device Online), (4) Blynk app on phone (optional).
- Screenshots folder ready as fallback if the internet dies.
- Sketch Serial Monitor visible in Velxio.

## Live demo flow (~3 minutes, during slide 10)

1. **Show Velxio** — "This is our Living Room: virtual ESP32 with DHT11, LDR and PIR.
   No hardware, as per the software-only rule." Point at the Serial Monitor lines updating
   every 2 seconds.
2. **Switch to Blynk dashboard** — same temperature/humidity/light values, live.
   "The ESP32 sends readings to Blynk Cloud on datastreams V0–V2; the dashboard shows them."
3. **Control** — press the Light switch OFF/ON in Blynk, flip back to Velxio: the LED changed.
   "Control flows the other way: Blynk to device on V3/V4/V5 — light, fan, door lock."
4. **Automation** — raise the temperature (DHT11 control in Velxio, or wait for simulated drift
   past 30 °C): fan turns ON by itself. "Rule one: fan ON above 30 degrees.
   Rule two: light ON when it gets dark. Rule three: alert above 35."
5. **Alert** — push temperature above 35 °C: High Temperature event fires in Blynk.
6. **History + report** — open SuperChart (temperature/humidity graph), then the Serial
   Monitor daily-report line: on-time, units, estimated PKR cost.
7. **Other rooms** — show Bedroom and Kitchen devices in Blynk: same template, three devices.
8. Close: "Sense, send, store, display, control — the full IoT loop, software only,
   on Velxio and Blynk, exactly as proposed."

If the internet fails: walk the screenshots in the same order and say the same lines.
Do not apologise repeatedly — one sentence, then continue.

## Likely viva questions (Sir Bilal) — short answers

**Q: Why software only?**
A: Your rule, Sir — 2-person teams do software only; 5-person teams do software plus
hardware. So we simulated the hardware in Velxio and used Blynk for cloud and dashboard,
the same tools as the Sensors Lab and Lab 10.

**Q: What is a datastream?**
A: A named channel between device and Blynk Cloud. V0 temperature, V1 humidity, V2 light
level go device-to-cloud; V3 light, V4 fan, V5 door lock go cloud-to-device; V6 motion;
the high-temperature alert is a Blynk Event. One template, three devices — one per room.

**Q: How often does data update, and why?**
A: Every 2 seconds from the sketch timer. Fast enough to feel live, slow enough not to
flood Blynk's free plan. The dashboard refreshes on the same values.

**Q: Where do the automation rules run — device or cloud?**
A: Both layers exist. The sketch enforces them on the device (fan above 30 °C, light when
dark, alert above 35 °C) so they work even if the dashboard is closed; Blynk Automations
can mirror the same rules in the cloud. Manual switches always override.

**Q: How is the electricity cost calculated without a meter?**
A: From simulated on-time and rated watts — light 12 W, fan 75 W. Units = watts × hours
÷ 1000. Cost = units × tariff (we used PKR 55 per unit, editable). The proposal stated
this clearly: no meter hardware, calculated estimate.

**Q: What happens if Wi-Fi disconnects?**
A: Blynk reconnects automatically when Wi-Fi returns; `BLYNK_CONNECTED` re-syncs the
switch states so the dashboard and device agree again. Readings resume every 2 seconds.
History has a gap for the offline period — that is honest behaviour.

**Q: Why ESP32 and not Arduino Uno?**
A: Built-in Wi-Fi. The Uno would need a separate Wi-Fi module; the ESP32 connects to
Blynk directly, same as Lab 10.

**Q: DHT11 accuracy/limits?**
A: Temperature ±2 °C, humidity ±5 %, range 0–50 °C. Enough for a home dashboard; a real
product would use DHT22 or BME280. In simulation the values drift realistically
(24–36 °C, 45–70 %) so rules can be tested on demand.

**Q: How would this become real hardware?**
A: Same sketch, real ESP32 board, real DHT11/LDR/PIR and relay modules on the same pins,
home Wi-Fi credentials instead of the simulator's. Template, datastreams, dashboard and
rules stay unchanged — that is the point of building it this way.

**Q: Security?**
A: Each device has its own Auth Token; only someone with the token and Blynk login can
control it. Door lock defaults to locked on startup. A production version would add
per-user access control in Blynk.

**Q: Who did what?**
A: As in the proposal — Hafiz: Velxio circuits and sketch. Muneeb: Blynk template,
datastreams, automations and dashboard. Both tested the full system together and both
can explain every part.

## One-line summary if asked "what is your project?"

"A software-only smart home: three rooms simulated in Velxio, live on a Blynk dashboard
with control, automation, alerts, history graphs and a daily PKR usage report —
the complete IoT loop without buying any hardware."
