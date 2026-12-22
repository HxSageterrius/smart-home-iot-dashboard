/*************************************************************
  Smart Home IoT Dashboard — Velxio + Blynk (software only)
  Internet of Things (CSE-6507) · Section G · BSCS 7th Semester
  Lahore Garrison University

  Team: Hafiz Muhammad Hamza Khalid (FA-2023-BSCS-283)
        Muneeb Maroof               (FA-2023-BSCS-247)
  Submitted to: Sir Bilal Ahmad Baig

  One Blynk template, three devices (one per room). Flash this
  same sketch into each room's virtual ESP32 in Velxio, changing
  only the three lines marked CHANGE PER ROOM below.

  Datastreams (per proposal):
    V0  Temperature    (device -> Blynk, deg C)
    V1  Humidity       (device -> Blynk, %)
    V2  Light level    (device -> Blynk, 0-4095)
    V3  Light switch   (Blynk -> device, 0/1)
    V4  Fan switch     (Blynk -> device, 0/1)
    V5  Door lock      (Blynk -> device, 0/1)  [proposal device list]
    V6  Motion (PIR)   (device -> Blynk, 0/1)
    V7  High-temp alert event (> 35 C) — Blynk Event "high_temp"

  Automation rules (proposal):
    - Fan ON automatically above 30 C
    - Light ON automatically when light level is low (< 800)
    - Alert event above 35 C
  Manual switches in Blynk always override until the next
  automatic threshold crossing.

  Wiring (Velxio virtual ESP32):
    DHT11 data  -> GPIO 4      LDR (analog) -> GPIO 34
    PIR out     -> GPIO 27     Light relay/LED -> GPIO 2
    Fan relay   -> GPIO 5      Door lock servo/LED -> GPIO 18

  SIMULATE_SENSORS 1 = realistic drifting values generated in
  code (demo-safe even if a virtual sensor is not wired).
  Set to 0 to read the actual Velxio DHT11/LDR/PIR parts.
 *************************************************************/

// ---- CHANGE PER ROOM (from Blynk Console > Device Info) ----
#define BLYNK_TEMPLATE_ID   "TMPL6bxt-FACw"
#define BLYNK_TEMPLATE_NAME "Smart Home IoT Dashboard"
#define BLYNK_AUTH_TOKEN    "YourAuthTokenHere"
#define ROOM_NAME           "Living Room"   // "Bedroom" / "Kitchen"
// -------------------------------------------------------------

#define SIMULATE_SENSORS 1

#include <WiFi.h>
#include <WiFiClient.h>
#include <BlynkSimpleEsp32.h>

#if !SIMULATE_SENSORS
#include <DHT.h>
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);
#endif

char ssid[] = "VelxioWiFi";      // Velxio virtual Wi-Fi
char pass[] = "";                // no password in simulation

// Pins
const int PIN_LDR   = 34;
const int PIN_PIR   = 27;
const int PIN_LIGHT = 2;
const int PIN_FAN   = 5;
const int PIN_LOCK  = 18;

// Thresholds (proposal rules)
const float FAN_ON_TEMP   = 30.0;   // fan ON above 30 C
const float ALERT_TEMP    = 35.0;   // alert above 35 C
const int   LIGHT_ON_LUX  = 800;    // light ON when dark (0-4095)

// Device state
bool lightOn = false, fanOn = false, doorLocked = true;
bool alertSent = false;

// Energy tracking for the daily report (rated watts)
const float LIGHT_WATTS = 12.0;   // LED bulb
const float FAN_WATTS   = 75.0;   // ceiling fan
const float PKR_PER_UNIT = 55.0;  // approx. tariff, PKR per kWh
unsigned long lightOnSince = 0, fanOnSince = 0;
unsigned long lightOnTotalMs = 0, fanOnTotalMs = 0;

// Simulated sensor state (realistic drift)
float simTemp = 28.0, simHum = 58.0;
int   simLight = 1400;
unsigned long lastTick = 0;

BlynkTimer timer;

void setLight(bool on, const char* why) {
  if (on == lightOn) return;
  lightOn = on;
  digitalWrite(PIN_LIGHT, on ? HIGH : LOW);
  if (on) lightOnSince = millis();
  else    lightOnTotalMs += millis() - lightOnSince;
  Blynk.virtualWrite(V3, on ? 1 : 0);
  Serial.printf("[%s] Light %s (%s)\n", ROOM_NAME, on ? "ON" : "OFF", why);
}

void setFan(bool on, const char* why) {
  if (on == fanOn) return;
  fanOn = on;
  digitalWrite(PIN_FAN, on ? HIGH : LOW);
  if (on) fanOnSince = millis();
  else    fanOnTotalMs += millis() - fanOnSince;
  Blynk.virtualWrite(V4, on ? 1 : 0);
  Serial.printf("[%s] Fan %s (%s)\n", ROOM_NAME, on ? "ON" : "OFF", why);
}

// ---- Blynk -> device: manual switches ----
BLYNK_WRITE(V3) { setLight(param.asInt() == 1, "manual switch"); }
BLYNK_WRITE(V4) { setFan(param.asInt() == 1, "manual switch"); }
BLYNK_WRITE(V5) {
  doorLocked = (param.asInt() == 1);
  digitalWrite(PIN_LOCK, doorLocked ? HIGH : LOW);
  Serial.printf("[%s] Door %s (manual switch)\n",
                ROOM_NAME, doorLocked ? "LOCKED" : "UNLOCKED");
}

BLYNK_CONNECTED() {
  Blynk.syncVirtual(V3, V4, V5);   // restore switch states
  Serial.printf("[%s] Connected to Blynk Cloud\n", ROOM_NAME);
}

void readSensors(float &temp, float &hum, int &light, int &motion) {
#if SIMULATE_SENSORS
  // Slow realistic drift: temp 24-36 C, humidity 45-70%
  simTemp += (random(-30, 31)) / 100.0;
  simTemp = constrain(simTemp, 24.0, 36.0);
  simHum  += (random(-40, 41)) / 100.0;
  simHum   = constrain(simHum, 45.0, 70.0);
  simLight += random(-120, 121);
  simLight  = constrain(simLight, 100, 3500);
  temp = simTemp; hum = simHum; light = simLight;
  motion = (random(0, 10) < 3) ? 1 : 0;   // occasional motion
#else
  temp = dht.readTemperature();
  hum  = dht.readHumidity();
  if (isnan(temp)) temp = 0;
  if (isnan(hum))  hum  = 0;
  light  = analogRead(PIN_LDR);
  motion = digitalRead(PIN_PIR);
#endif
}

void sendReadings() {
  float temp, hum; int light, motion;
  readSensors(temp, hum, light, motion);

  Blynk.virtualWrite(V0, temp);
  Blynk.virtualWrite(V1, hum);
  Blynk.virtualWrite(V2, light);
  Blynk.virtualWrite(V6, motion);

  Serial.printf("[%s] Temp %.1f C | Hum %.0f%% | Light %d | Motion %d\n",
                ROOM_NAME, temp, hum, light, motion);

  // ---- Automation rules ----
  if (temp > FAN_ON_TEMP)  setFan(true,  "auto: temp > 30 C");
  if (light < LIGHT_ON_LUX) setLight(true, "auto: dark");

  if (temp > ALERT_TEMP && !alertSent) {
    Blynk.logEvent("high_temp",
      String(ROOM_NAME) + " temperature above 35 C: " + String(temp, 1) + " C");
    Serial.printf("[%s] ALERT sent: temp %.1f C > 35 C\n", ROOM_NAME, temp);
    alertSent = true;
  }
  if (temp < ALERT_TEMP - 1.0) alertSent = false;  // re-arm with hysteresis
}

// Daily usage report -> Serial + Blynk terminal-style values
void printDailyReport() {
  unsigned long lMs = lightOnTotalMs + (lightOn ? millis() - lightOnSince : 0);
  unsigned long fMs = fanOnTotalMs   + (fanOn   ? millis() - fanOnSince   : 0);
  float units = (LIGHT_WATTS * lMs + FAN_WATTS * fMs) / 3600000000.0; // kWh
  float cost  = units * PKR_PER_UNIT;
  Serial.printf("[%s] Daily report: light %.1f min, fan %.1f min, "
                "%.3f units, est. PKR %.2f\n",
                ROOM_NAME, lMs / 60000.0, fMs / 60000.0, units, cost);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LIGHT, OUTPUT);
  pinMode(PIN_FAN, OUTPUT);
  pinMode(PIN_LOCK, OUTPUT);
  pinMode(PIN_PIR, INPUT);
  digitalWrite(PIN_LOCK, HIGH);   // door locked by default
#if !SIMULATE_SENSORS
  dht.begin();
#endif
  randomSeed(analogRead(0));

  Blynk.begin(BLYNK_AUTH_TOKEN, ssid, pass);
  timer.setInterval(2000L, sendReadings);      // every 2 seconds (proposal)
  timer.setInterval(60000L, printDailyReport); // report line every minute
  Serial.printf("[%s] Smart Home node started\n", ROOM_NAME);
}

void loop() {
  Blynk.run();
  timer.run();
}
