# Temperature Converter &mdash; OASIS INFOBYTE Level 1 Task 3

A modern, accurate, and temperature-inspired **Temperature Conversion Studio** engineered with **Semantic HTML5**, **Modern CSS3 (Icy Blue, Soft Sky Blue & Warm Orange Accents)**, and **Vanilla ES6+ JavaScript**.

> **Project:** Temperature Converter  
> **Internship:** OASIS INFOBYTE  
> **Track:** Web Development and Designing  
> **Level:** Level 1  
> **Task:** Task 3 &mdash; Temperature Converter  
> **Developer:** **BOYA KALYAN**  
> **Technologies:** HTML5, CSS3, Vanilla ES6+ JavaScript  

---

## 📸 Application Previews

| Desktop Interface (1280px) | Mobile Experience (500px) |
|:---:|:---:|
| ![TEMPERA Desktop](screenshots/desktop-preview.png) | ![TEMPERA Mobile](screenshots/mobile-preview.png) |

---

## 🌡️ Temperature-Inspired Visual Identity

This project has its own unique visual identity designed specifically around temperature physics and thermal aesthetics:

- **Thermal Color Palette:**
  - **Clean Light Background (`#F8FAFC` to `#F0F9FF`)**: Bright, crisp canvas with subtle ambient thermal gradient waves.
  - **Icy Blue & Soft Sky Blue (`#0284C7`, `#38BDF8`, `#BAE6FD`)**: Cold and sub-freezing states, button states, and brand marks.
  - **Warm Amber & Coral Orange (`#D97706`, `#EA580C`, `#DC2626`)**: Dynamically activates as temperatures rise into warm, hot, and boiling zones.
  - **Charcoal Typography (`#0F172A`, `#334155`)**: Razor-sharp readability and high contrast.
- **Interactive Live Thermometer Visualizer:**
  - Realistic glass tube with graduation ticks (`-273°C`, `-50°C`, `0°C`, `25°C`, `50°C`, `100°C`).
  - Reactive fluid column and glowing bulb that dynamically rises and shifts color based on the calculated temperature.
  - Live telemetry readout displaying the equivalent Celsius temperature, thermal classification tag, and physical state explanation.
- **No Unrelated Content:**
  - 100% focused on the temperature converter task.
  - Zero portfolio sections, developer dossiers, or unrelated dashboards.

---

## ⚡ Core Features

### 1. 6-Way Thermodynamic Conversion
Accurate conversion across all six permutations:
- **Celsius &rarr; Fahrenheit**
- **Fahrenheit &rarr; Celsius**
- **Celsius &rarr; Kelvin**
- **Kelvin &rarr; Celsius**
- **Fahrenheit &rarr; Kelvin**
- **Kelvin &rarr; Fahrenheit**

### 2. Physical Absolute-Zero Boundary Enforcement
- Strictly prevents temperatures below **Absolute Zero** (`-273.15 °C`, `-459.67 °F`, `0 K`), the physical threshold where thermal kinetic motion ceases.
- Displays friendly, clear in-app validation messages rather than disruptive browser alerts.

### 3. Step-by-Step Mathematical Proof
- Displays the certified scientific formula alongside the exact arithmetic substitution (e.g. `(100 × 9/5) + 32 = 180 + 32 = 212 °F`).

### 4. Quick Temperature Presets
One-click shortcuts that automatically populate the input and update the conversion result:
- ❄️ **Freezing Point:** `0 °C → 32 °F`
- 🌿 **Room Temperature:** `25 °C → 77 °F`
- 🩺 **Body Temperature:** `37 °C → 98.6 °F`
- ♨️ **Boiling Point:** `100 °C → 212 °F`
- 🧊 **Dry Ice Sublimation:** `-78.5 °C → 194.65 K`
- 🌌 **Absolute Zero:** `0 K → -273.15 °C`

### 5. Recent Conversion History (localStorage)
- Stores up to 5 recent conversions locally across browser sessions.
- Displays original value, original unit, converted value, target unit, and timestamp.
- **1-Click "Reuse"**: Immediately restores any past conversion into the input field.
- **Clear History**: Dedicated button to purge the session log.

### 6. Temperature Scales Guide
Concise, educational reference cards explaining the history and fixed calibration points of:
- **Celsius (°C)** (Anders Celsius, 1742)
- **Fahrenheit (°F)** (Daniel Gabriel Fahrenheit, 1724)
- **Kelvin (K)** (Lord Kelvin, 1848)

### 7. Usability & Micro-Interactions
- **Swap Units (`⇄`)**: 180° rotation micro-interaction with instant reciprocal conversion.
- **Copy to Clipboard**: 1-click result copy with visual `"Copied!"` badge feedback.
- **Clear Input (`×`)**: Quick field clear that appears only when text is entered.
- **Keyboard Enter**: Full `Enter` key support from the input field.
- **Reset Button**: Restores the converter cleanly.

---

## 📐 Mathematically Accurate Formulas

| Conversion Direction | Scientific Formula |
|---|---|
| **Celsius to Fahrenheit** | `°F = (°C × 9/5) + 32` |
| **Fahrenheit to Celsius** | `°C = (°F − 32) × 5/9` |
| **Celsius to Kelvin** | `K = °C + 273.15` |
| **Kelvin to Celsius** | `°C = K − 273.15` |
| **Fahrenheit to Kelvin** | `K = (°F − 32) × 5/9 + 273.15` |
| **Kelvin to Fahrenheit** | `°F = (K − 273.15) × 9/5 + 32` |

---

## 🧪 Testing Details & Verified Test Matrix

Every mandatory conversion, edge case, and physical boundary has been tested and passed:

| # | Conversion | Input | Target Scale | Expected Result | Actual Result | Status |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **1** | Celsius &rarr; Fahrenheit | `0 °C` | Fahrenheit | `32 °F` | `32 °F` | **PASS** ✅ |
| **2** | Celsius &rarr; Fahrenheit | `100 °C` | Fahrenheit | `212 °F` | `212 °F` | **PASS** ✅ |
| **3** | Fahrenheit &rarr; Celsius | `32 °F` | Celsius | `0 °C` | `0 °C` | **PASS** ✅ |
| **4** | Fahrenheit &rarr; Celsius | `212 °F` | Celsius | `100 °C` | `100 °C` | **PASS** ✅ |
| **5** | Celsius &rarr; Kelvin | `0 °C` | Kelvin | `273.15 K` | `273.15 K` | **PASS** ✅ |
| **6** | Kelvin &rarr; Celsius | `273.15 K` | Celsius | `0 °C` | `0 °C` | **PASS** ✅ |
| **7** | Fahrenheit &rarr; Kelvin | `32 °F` | Kelvin | `273.15 K` | `273.15 K` | **PASS** ✅ |
| **8** | Kelvin &rarr; Fahrenheit | `273.15 K` | Fahrenheit | `32 °F` | `32 °F` | **PASS** ✅ |
| **9** | Negative parity | `-40 °C` | Fahrenheit | `-40 °F` | `-40 °F` | **PASS** ✅ |
| **10** | Negative parity | `-40 °F` | Celsius | `-40 °C` | `-40 °C` | **PASS** ✅ |
| **11** | Dry Ice sublimation | `-78.5 °C` | Fahrenheit | `-109.3 °F` | `-109.3 °F` | **PASS** ✅ |
| **12** | Dry Ice to Kelvin | `-78.5 °C` | Kelvin | `194.65 K` | `194.65 K` | **PASS** ✅ |
| **13** | Absolute zero limit | `-273.15 °C` | Kelvin | `0 K` | `0 K` | **PASS** ✅ |
| **14** | Absolute zero limit | `0 K` | Celsius | `-273.15 °C` | `-273.15 °C` | **PASS** ✅ |
| **15** | Absolute zero limit | `-459.67 °F` | Kelvin | `0 K` | `0 K` | **PASS** ✅ |
| **16** | Body temperature | `37 °C` | Fahrenheit | `98.6 °F` | `98.6 °F` | **PASS** ✅ |
| **17** | Room temperature | `25 °C` | Fahrenheit | `77 °F` | `77 °F` | **PASS** ✅ |
| **18** | Sub-absolute zero check | `< -273.15 °C` | Celsius | In-App Error | Friendly Notice Displayed | **PASS** ✅ |
| **19** | Empty / invalid input | Empty string | &mdash; | Validation Warning | Friendly Notice Displayed | **PASS** ✅ |

---

## 📁 Project Structure

```
WebDev-L1-TemperatureConverter/
│
├── index.html                  # Semantic HTML5 markup, ARIA labels, visual thermometer & presets
├── style.css                   # Custom temperature styling, responsive layouts, icy/warm palette
├── script.js                   # 6-way conversion engine, boundary checks & dynamic thermometer
├── README.md                   # Project documentation & OASIS INFOBYTE submission portfolio
└── screenshots/
    ├── desktop-preview.png     # Full desktop viewport capture (1280px)
    └── mobile-preview.png      # Mobile viewport capture (500px)
```

---

## 🚀 How to Run the Application

### Option A: VS Code Live Server (Recommended)
1. Open Visual Studio Code.
2. Select **File &rarr; Open Folder...** and choose:
   ```
   c:\Users\abhieee\OneDrive\Desktop\intenship\WebDev-L1-TemperatureConverter
   ```
3. Right-click `index.html` and click **"Open with Live Server"**.
4. The application opens automatically in your browser at `http://127.0.0.1:5500`.

### Option B: Python Local Server
Open PowerShell in the project directory:
```powershell
cd "c:\Users\abhieee\OneDrive\Desktop\intenship\WebDev-L1-TemperatureConverter"
python -m http.server 8000
```
Open `http://localhost:8000` in Google Chrome, Microsoft Edge, or Firefox.

### Option C: Direct File Opening
Double-click `index.html` directly in Windows File Explorer. All logic runs client-side with zero external build tools or npm dependencies.
