/**
 * ==========================================================================
 * TEMPERA — TEMPERATURE CONVERSION STUDIO JAVASCRIPT ENGINE
 * Full 6-Way Thermodynamic Conversion · Boundary Validation · History Storage
 * Interactive Dynamic Thermometer Visualizer
 * OASIS INFOBYTE Web Development Internship · Level 1 Task 3
 * Developer: BOYA KALYAN · Sathyabama University (2025–2029)
 * ==========================================================================
 */

(function () {
  'use strict';

  /* ==========================================================================
     01. CONSTANTS & PHYSICAL BOUNDARIES
     ========================================================================== */
  const ABSOLUTE_ZERO = {
    C: -273.15,
    F: -459.67,
    K: 0.0
  };

  const UNIT_SYMBOLS = {
    C: '°C',
    F: '°F',
    K: 'K'
  };

  const UNIT_NAMES = {
    C: 'Celsius',
    F: 'Fahrenheit',
    K: 'Kelvin'
  };

  const STORAGE_KEY = 'tempera_conversion_history';
  const MAX_HISTORY = 5;

  /* ==========================================================================
     02. DOM ELEMENT REFERENCES
     ========================================================================== */
  const form = document.getElementById('converterForm');
  const tempInput = document.getElementById('tempInput');
  const inputWrapper = document.getElementById('inputWrapper');
  const inputLimitHint = document.getElementById('inputLimitHint');
  const clearInputBtn = document.getElementById('clearInputBtn');
  const inputUnitSymbol = document.getElementById('inputUnitSymbol');

  const fromUnitSelect = document.getElementById('fromUnit');
  const toUnitSelect = document.getElementById('toUnit');
  const swapUnitsBtn = document.getElementById('swapUnitsBtn');
  const resetBtn = document.getElementById('resetBtn');

  const validationNotice = document.getElementById('validationNotice');
  const validationMessage = document.getElementById('validationMessage');

  const resultStage = document.getElementById('resultStage');
  const resultValue = document.getElementById('resultValue');
  const resultUnit = document.getElementById('resultUnit');
  const resultSentence = document.getElementById('resultSentence');
  const thermalStateBadge = document.getElementById('thermalStateBadge');
  const copyResultBtn = document.getElementById('copyResultBtn');
  const copyBtnText = document.getElementById('copyBtnText');

  const formulaCard = document.getElementById('formulaCard');
  const formulaName = document.getElementById('formulaName');
  const formulaEquation = document.getElementById('formulaEquation');
  const formulaSubstitution = document.getElementById('formulaSubstitution');

  // Thermometer Elements
  const mercuryFluid = document.getElementById('mercuryFluid');
  const bulbFluid = document.getElementById('bulbFluid');
  const celsiusReading = document.getElementById('celsiusReading');
  const thermalTag = document.getElementById('thermalTag');
  const thermalDesc = document.getElementById('thermalDesc');

  // History & Presets
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  // Mobile Drawer
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');
  const drawerLinks = document.querySelectorAll('.drawer-nav-link');

  /* ==========================================================================
     03. NUMBER FORMATTING UTILITIES
     Up to 2 decimal places, removes unnecessary trailing zeros.
     Avoids floating point rounding anomalies like 31.999999999999996 -> 32.
     ========================================================================== */
  function formatNumber(num) {
    if (isNaN(num)) return '0';
    const rounded = Math.round((num + Number.EPSILON) * 100) / 100;
    return parseFloat(rounded.toFixed(2)).toString();
  }

  /* ==========================================================================
     04. THERMODYNAMIC CONVERSION CORE
     Calculates converted value, formula representation & arithmetic substitution
     ========================================================================== */
  function convertTemperature(value, from, to) {
    let result = value;
    let formulaStr = '';
    let equationStr = '';
    let substStr = '';
    let valInC = value;

    // Convert input to Celsius for uniform thermal classification
    if (from === 'C') {
      valInC = value;
    } else if (from === 'F') {
      valInC = (value - 32) * (5 / 9);
    } else if (from === 'K') {
      valInC = value - 273.15;
    }

    // Execute specific unit conversion
    if (from === to) {
      result = value;
      formulaStr = `Identical Unit Scale (${UNIT_NAMES[from]})`;
      equationStr = `${UNIT_SYMBOLS[from]} = ${UNIT_SYMBOLS[from]}`;
      substStr = `No transformation required: ${formatNumber(value)} ${UNIT_SYMBOLS[from]} = ${formatNumber(value)} ${UNIT_SYMBOLS[to]}`;
    } else if (from === 'C' && to === 'F') {
      result = (value * 9 / 5) + 32;
      formulaStr = 'Celsius to Fahrenheit Formula';
      equationStr = '°F = (°C × 9/5) + 32';
      const step1 = formatNumber(value * 9 / 5);
      substStr = `(${formatNumber(value)} × 9/5) + 32 = ${step1} + 32 = ${formatNumber(result)} °F`;
    } else if (from === 'F' && to === 'C') {
      result = (value - 32) * 5 / 9;
      formulaStr = 'Fahrenheit to Celsius Formula';
      equationStr = '°C = (°F − 32) × 5/9';
      const step1 = formatNumber(value - 32);
      substStr = `(${formatNumber(value)} − 32) × 5/9 = ${step1} × 5/9 = ${formatNumber(result)} °C`;
    } else if (from === 'C' && to === 'K') {
      result = value + 273.15;
      formulaStr = 'Celsius to Kelvin Formula';
      equationStr = 'K = °C + 273.15';
      substStr = `${formatNumber(value)} + 273.15 = ${formatNumber(result)} K`;
    } else if (from === 'K' && to === 'C') {
      result = value - 273.15;
      formulaStr = 'Kelvin to Celsius Formula';
      equationStr = '°C = K − 273.15';
      substStr = `${formatNumber(value)} − 273.15 = ${formatNumber(result)} °C`;
    } else if (from === 'F' && to === 'K') {
      result = (value - 32) * 5 / 9 + 273.15;
      formulaStr = 'Fahrenheit to Kelvin Formula';
      equationStr = 'K = (°F − 32) × 5/9 + 273.15';
      const step1 = formatNumber((value - 32) * 5 / 9);
      substStr = `(${formatNumber(value)} − 32) × 5/9 + 273.15 = ${step1} + 273.15 = ${formatNumber(result)} K`;
    } else if (from === 'K' && to === 'F') {
      result = (value - 273.15) * 9 / 5 + 32;
      formulaStr = 'Kelvin to Fahrenheit Formula';
      equationStr = '°F = (K − 273.15) × 9/5 + 32';
      const step1 = formatNumber(value - 273.15);
      const step2 = formatNumber(step1 * 9 / 5);
      substStr = `(${formatNumber(value)} − 273.15) × 9/5 + 32 = (${step1} × 9/5) + 32 = ${step2} + 32 = ${formatNumber(result)} °F`;
    }

    return {
      result,
      valInC,
      formulaStr,
      equationStr,
      substStr
    };
  }

  /* ==========================================================================
     05. THERMAL CLASSIFICATION & INTERACTIVE THERMOMETER
     ========================================================================== */
  function getThermalClassification(valInC) {
    if (valInC <= -273.1) {
      return { label: 'Absolute Zero', badgeClass: 'badge-subzero', tag: 'Absolute Zero (0 K)', desc: 'Minimum classical kinetic energy. Particle motion ceases.' };
    }
    if (valInC < -50) {
      return { label: 'Deep Cryogenic', badgeClass: 'badge-subzero', tag: 'Cryogenic Range', desc: 'Extreme cold typical of liquid gases and planetary voids.' };
    }
    if (valInC < 0) {
      return { label: 'Sub-Freezing', badgeClass: 'badge-subzero', tag: 'Sub-Zero Frost', desc: 'Below the equilibrium freezing temperature of pure water.' };
    }
    if (Math.abs(valInC - 0) < 0.05) {
      return { label: 'Freezing Point', badgeClass: 'badge-freezing', tag: 'Ice-Water Equilibrium', desc: 'Phase transition boundary between liquid water and solid ice.' };
    }
    if (valInC > 0 && valInC < 18) {
      return { label: 'Cool Climate', badgeClass: 'badge-cold', tag: 'Cool Ambient', desc: 'Chilly environmental temperature requiring thermal insulation.' };
    }
    if (valInC >= 18 && valInC <= 25) {
      return { label: 'Room Comfort', badgeClass: 'badge-room', tag: 'Room Temperature', desc: 'Optimal thermodynamic ambient comfort zone (20°C–25°C).' };
    }
    if (Math.abs(valInC - 37) < 0.5) {
      return { label: 'Body Core', badgeClass: 'badge-warm', tag: 'Human Body Core', desc: 'Normal healthy mammalian physiological core temperature (37°C).' };
    }
    if (valInC > 25 && valInC < 37) {
      return { label: 'Warm Weather', badgeClass: 'badge-warm', tag: 'Warm Zone', desc: 'Warm ambient weather exceeding standard room comfort.' };
    }
    if (valInC > 37 && valInC < 100) {
      return { label: 'Scalding Heat', badgeClass: 'badge-hot', tag: 'High Thermal Energy', desc: 'Dangerously hot liquid temperature approaching phase shift.' };
    }
    if (Math.abs(valInC - 100) < 0.05) {
      return { label: 'Boiling Point', badgeClass: 'badge-boiling', tag: 'Vaporization Point', desc: 'Water boils and shifts into steam at standard 1 atm pressure.' };
    }
    return { label: 'Superheated', badgeClass: 'badge-boiling', tag: 'Superheated Steam', desc: 'Gaseous state with thermal energy exceeding 100°C.' };
  }

  function updateThermometer(valInC) {
    if (!mercuryFluid) return;

    // Piece-wise calculation of fluid height for natural visualization:
    // -273.15C maps to 5%, 0C maps to 40%, 25C maps to 60%, 100C maps to 95%
    let heightPct = 40;
    if (valInC <= -273.15) {
      heightPct = 5;
    } else if (valInC < 0) {
      heightPct = 5 + ((valInC + 273.15) / 273.15) * 35;
    } else if (valInC <= 100) {
      heightPct = 40 + (valInC / 100) * 55;
    } else {
      heightPct = Math.min(98, 95 + ((valInC - 100) / 50) * 3);
    }

    mercuryFluid.style.height = `${heightPct.toFixed(1)}%`;

    // Dynamic color gradient based on temperature
    let fluidGradient = 'linear-gradient(180deg, #0284C7 0%, #38BDF8 100%)';
    let bulbColor = '#0284C7';

    if (valInC < 0) {
      fluidGradient = 'linear-gradient(180deg, #0284C7 0%, #38BDF8 100%)';
      bulbColor = '#0284C7';
    } else if (valInC >= 0 && valInC < 30) {
      fluidGradient = 'linear-gradient(180deg, #059669 0%, #0284C7 100%)';
      bulbColor = '#059669';
    } else if (valInC >= 30 && valInC < 70) {
      fluidGradient = 'linear-gradient(180deg, #D97706 0%, #F59E0B 100%)';
      bulbColor = '#D97706';
    } else {
      fluidGradient = 'linear-gradient(180deg, #EA580C 0%, #DC2626 100%)';
      bulbColor = '#EA580C';
    }

    mercuryFluid.style.background = fluidGradient;
    if (bulbFluid) {
      bulbFluid.style.background = bulbColor;
    }

    // Telemetry Box
    const info = getThermalClassification(valInC);
    if (celsiusReading) {
      celsiusReading.textContent = `${formatNumber(valInC)} °C`;
    }
    if (thermalTag) {
      thermalTag.textContent = info.tag;
      thermalTag.style.color = bulbColor;
    }
    if (thermalDesc) {
      thermalDesc.textContent = info.desc;
    }
  }

  /* ==========================================================================
     06. VALIDATION & ERROR HANDLING
     ========================================================================== */
  function showError(msg) {
    if (validationNotice && validationMessage) {
      validationMessage.textContent = msg;
      validationNotice.style.display = 'flex';
    }
    if (inputWrapper) {
      inputWrapper.classList.add('is-invalid');
    }
  }

  function clearError() {
    if (validationNotice) {
      validationNotice.style.display = 'none';
    }
    if (inputWrapper) {
      inputWrapper.classList.remove('is-invalid');
    }
  }

  function validateInput(rawVal, fromUnit) {
    clearError();

    // 1. Check for empty input
    if (rawVal === null || rawVal === undefined || rawVal.trim() === '') {
      showError('Please enter a temperature value to convert.');
      return null;
    }

    const numVal = parseFloat(rawVal);

    // 2. Check for non-numeric input
    if (isNaN(numVal)) {
      showError('Invalid input: Please enter a valid numerical value.');
      return null;
    }

    // 3. Absolute Zero Boundary Verification
    const minAllowed = ABSOLUTE_ZERO[fromUnit];
    if (numVal < minAllowed) {
      showError(
        `Physical Limit Exceeded: The temperature ${formatNumber(numVal)} ${UNIT_SYMBOLS[fromUnit]} is below Thermodynamic Absolute Zero (${minAllowed} ${UNIT_SYMBOLS[fromUnit]}). In classical thermodynamics, no matter can exist below absolute zero.`
      );
      return null;
    }

    return numVal;
  }

  /* ==========================================================================
     07. RECENT CONVERSION HISTORY (LOCALSTORAGE)
     ========================================================================== */
  function loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.warn('LocalStorage access warning:', e);
      return [];
    }
  }

  function saveHistory(entry) {
    try {
      const history = loadHistory();
      if (
        history.length > 0 &&
        history[0].fromVal === entry.fromVal &&
        history[0].fromUnit === entry.fromUnit &&
        history[0].toUnit === entry.toUnit
      ) {
        return;
      }
      history.unshift(entry);
      if (history.length > MAX_HISTORY) {
        history.pop();
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      renderHistory();
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }

  function renderHistory() {
    if (!historyList) return;
    const history = loadHistory();

    if (history.length === 0) {
      historyList.innerHTML = `
        <li class="history-empty">
          No recent conversions recorded yet. Convert a temperature above to begin logging.
        </li>
      `;
      return;
    }

    historyList.innerHTML = '';
    history.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.innerHTML = `
        <div class="history-conversion-text">
          <span>${formatNumber(item.fromVal)} ${UNIT_SYMBOLS[item.fromUnit]}</span>
          <span class="history-arrow" aria-hidden="true">&rarr;</span>
          <span>${formatNumber(item.toVal)} ${UNIT_SYMBOLS[item.toUnit]}</span>
        </div>
        <div class="history-meta-right">
          <span class="history-time">${item.time || 'Just now'}</span>
          <button type="button" class="history-reuse-btn" data-from-val="${item.fromVal}" data-from-unit="${item.fromUnit}" data-to-unit="${item.toUnit}" title="Reload this conversion">
            Reuse
          </button>
        </div>
      `;
      historyList.appendChild(li);
    });

    historyList.querySelectorAll('.history-reuse-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fVal = btn.getAttribute('data-from-val');
        const fUnit = btn.getAttribute('data-from-unit');
        const tUnit = btn.getAttribute('data-to-unit');
        populateAndConvert(fVal, fUnit, tUnit, true);
      });
    });
  }

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      renderHistory();
    });
  }

  /* ==========================================================================
     08. PERFORM CONVERSION WORKFLOW
     ========================================================================== */
  function executeConversion() {
    const rawVal = tempInput ? tempInput.value : '';
    const fromUnit = fromUnitSelect ? fromUnitSelect.value : 'C';
    const toUnit = toUnitSelect ? toUnitSelect.value : 'F';

    const validNum = validateInput(rawVal, fromUnit);
    if (validNum === null) return false;

    const conv = convertTemperature(validNum, fromUnit, toUnit);

    // Update Result Stage DOM
    if (resultValue) resultValue.textContent = formatNumber(conv.result);
    if (resultUnit) resultUnit.textContent = UNIT_SYMBOLS[toUnit];

    if (resultSentence) {
      resultSentence.textContent = `${formatNumber(validNum)} ${UNIT_SYMBOLS[fromUnit]} is equivalent to exactly ${formatNumber(conv.result)} ${UNIT_SYMBOLS[toUnit]}`;
    }

    // Thermal State Classification
    const classInfo = getThermalClassification(conv.valInC);
    if (thermalStateBadge) {
      thermalStateBadge.textContent = classInfo.label;
      thermalStateBadge.className = `thermal-badge ${classInfo.badgeClass}`;
    }

    // Interactive Thermometer Update
    updateThermometer(conv.valInC);

    // Formula & Substitution Update
    if (formulaName) formulaName.textContent = conv.formulaStr;
    if (formulaEquation) formulaEquation.textContent = conv.equationStr;
    if (formulaSubstitution) formulaSubstitution.textContent = `Calculation: ${conv.substStr}`;

    // Record to Recent History
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    saveHistory({
      fromVal: validNum,
      fromUnit: fromUnit,
      toVal: conv.result,
      toUnit: toUnit,
      time: timeStr
    });

    return true;
  }

  /* ==========================================================================
     09. POPULATE & CONVERT PRESET ITEM
     ========================================================================== */
  function populateAndConvert(value, from, to, shouldScroll = false) {
    if (tempInput) {
      tempInput.value = value;
      updateClearBtnVisibility();
    }
    if (fromUnitSelect) {
      fromUnitSelect.value = from;
    }
    if (toUnitSelect) {
      toUnitSelect.value = to;
    }

    updateInputUnitLabels();
    clearError();
    executeConversion();

    if (shouldScroll) {
      const mainCard = document.getElementById('mainConverterCard');
      if (mainCard) {
        mainCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  /* ==========================================================================
     10. DYNAMIC UI LABELS & SWAP LOGIC
     ========================================================================== */
  function updateInputUnitLabels() {
    const fromUnit = fromUnitSelect ? fromUnitSelect.value : 'C';
    if (inputUnitSymbol) {
      inputUnitSymbol.textContent = UNIT_SYMBOLS[fromUnit];
    }
    if (inputLimitHint) {
      inputLimitHint.textContent = `Min: ${ABSOLUTE_ZERO[fromUnit]} ${UNIT_SYMBOLS[fromUnit]}`;
    }
  }

  function updateClearBtnVisibility() {
    if (!clearInputBtn || !tempInput) return;
    if (tempInput.value && tempInput.value.trim() !== '') {
      clearInputBtn.classList.add('is-active');
    } else {
      clearInputBtn.classList.remove('is-active');
    }
  }

  function swapUnits() {
    if (!fromUnitSelect || !toUnitSelect) return;

    if (swapUnitsBtn) {
      swapUnitsBtn.classList.add('is-spinning');
      setTimeout(() => swapUnitsBtn.classList.remove('is-spinning'), 350);
    }

    const temp = fromUnitSelect.value;
    fromUnitSelect.value = toUnitSelect.value;
    toUnitSelect.value = temp;

    updateInputUnitLabels();

    if (tempInput && tempInput.value.trim() !== '') {
      executeConversion();
    }
  }

  function resetConverter() {
    if (tempInput) {
      tempInput.value = '';
    }
    if (fromUnitSelect) fromUnitSelect.value = 'C';
    if (toUnitSelect) toUnitSelect.value = 'F';

    updateInputUnitLabels();
    updateClearBtnVisibility();
    clearError();

    // Re-seed default reference display (100°C -> 212°F) without auto-scroll
    populateAndConvert(100, 'C', 'F', false);
    if (tempInput) tempInput.value = '';
    updateClearBtnVisibility();
  }

  /* ==========================================================================
     11. COPY RESULT TO CLIPBOARD
     ========================================================================== */
  function copyResultToClipboard() {
    if (!resultValue || !resultUnit || !copyResultBtn) return;
    const textToCopy = `${resultValue.textContent} ${resultUnit.textContent}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(showCopiedState).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function showCopiedState() {
      copyResultBtn.classList.add('is-copied');
      if (copyBtnText) copyBtnText.textContent = 'Copied!';
      setTimeout(() => {
        copyResultBtn.classList.remove('is-copied');
        if (copyBtnText) copyBtnText.textContent = 'Copy';
      }, 2000);
    }

    function fallbackCopy() {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showCopiedState();
      } catch (e) {
        console.warn('Clipboard copy error:', e);
      }
      document.body.removeChild(textarea);
    }
  }

  /* ==========================================================================
     12. MOBILE NAVIGATION DRAWER
     ========================================================================== */
  function toggleMobileDrawer(open) {
    if (!mobileDrawer) return;
    if (open) {
      mobileDrawer.classList.add('is-open');
      mobileDrawer.setAttribute('aria-hidden', 'false');
      if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    } else {
      mobileDrawer.classList.remove('is-open');
      mobileDrawer.setAttribute('aria-hidden', 'true');
      if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  }

  /* ==========================================================================
     13. ATTACH ALL EVENT LISTENERS
     ========================================================================== */
  function initEventListeners() {
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        executeConversion();
      });
    }

    if (tempInput) {
      tempInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeConversion();
        }
      });
      tempInput.addEventListener('input', () => {
        clearError();
        updateClearBtnVisibility();
      });
    }

    if (clearInputBtn) {
      clearInputBtn.addEventListener('click', () => {
        if (tempInput) {
          tempInput.value = '';
          tempInput.focus();
          updateClearBtnVisibility();
          clearError();
        }
      });
    }

    if (fromUnitSelect) {
      fromUnitSelect.addEventListener('change', () => {
        updateInputUnitLabels();
        if (tempInput && tempInput.value.trim() !== '') {
          executeConversion();
        }
      });
    }

    if (toUnitSelect) {
      toUnitSelect.addEventListener('change', () => {
        if (tempInput && tempInput.value.trim() !== '') {
          executeConversion();
        }
      });
    }

    if (swapUnitsBtn) {
      swapUnitsBtn.addEventListener('click', swapUnits);
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', resetConverter);
    }

    if (copyResultBtn) {
      copyResultBtn.addEventListener('click', copyResultToClipboard);
    }

    // Presets click handler
    document.querySelectorAll('.preset-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const val = pill.getAttribute('data-value');
        const from = pill.getAttribute('data-from');
        const to = pill.getAttribute('data-to');
        populateAndConvert(val, from, to, true);
      });
    });

    // Mobile drawer listeners
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => toggleMobileDrawer(true));
    }
    if (drawerCloseBtn) {
      drawerCloseBtn.addEventListener('click', () => toggleMobileDrawer(false));
    }
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', () => toggleMobileDrawer(false));
    }
    drawerLinks.forEach((link) => {
      link.addEventListener('click', () => toggleMobileDrawer(false));
    });
  }

  /* ==========================================================================
     14. INITIALIZATION
     ========================================================================== */
  function init() {
    updateInputUnitLabels();
    initEventListeners();
    renderHistory();

    // Initialize with default state without auto-scrolling: 100 °C -> 212 °F
    populateAndConvert(100, 'C', 'F', false);

    console.log(
      '%c TEMPERA %c TEMPERATURE CONVERTER %c\nOASIS INFOBYTE Internship · Level 1 Task 3\nDeveloper: BOYA KALYAN (Sathyabama University)',
      'background: #0284C7; color: #FFFFFF; font-weight: bold; padding: 4px 8px; border-radius: 4px 0 0 4px;',
      'background: #E0F2FE; color: #0284C7; font-weight: bold; padding: 4px 8px; border-radius: 0 4px 4px 0;',
      'color: #64748B; font-size: 11px; padding-top: 4px;'
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
