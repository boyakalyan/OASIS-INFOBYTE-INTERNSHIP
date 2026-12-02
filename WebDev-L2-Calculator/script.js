/**
 * CALCULATOR — Precision Calculation Engine & UI Controller
 * Zero eval(), zero external libraries, minimal DOM updates.
 */

(function () {
  'use strict';

  /* ========================================================================
     1. MATHEMATICAL TOKENIZER & RECURSIVE-DESCENT PARSER (NO EVAL)
     ======================================================================== */

  class CalculationError extends Error {
    constructor(message) {
      super(message);
      this.name = 'CalculationError';
    }
  }

  const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'log', 'ln', 'sqrt']);

  /**
   * Converts a human-readable math string into structured tokens.
   */
  function tokenize(raw) {
    const tokens = [];
    const len = raw.length;
    let i = 0;

    while (i < len) {
      const ch = raw[i];

      if (ch === ' ' || ch === '\t' || ch === '\n') {
        i++;
        continue;
      }

      // Numeric literal (supports decimals and uppercase scientific notation E+ / E-)
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        let numStr = '';
        let dotCount = 0;

        while (i < len && ((raw[i] >= '0' && raw[i] <= '9') || raw[i] === '.')) {
          if (raw[i] === '.') {
            dotCount++;
            if (dotCount > 1) throw new CalculationError('Invalid number');
          }
          numStr += raw[i++];
        }

        if (numStr === '.') throw new CalculationError('Invalid number');

        // Uppercase 'E' scientific exponent from large formatted answers (e.g., 1.5E+12)
        if (i < len && raw[i] === 'E') {
          let expStr = 'E';
          let j = i + 1;
          if (j < len && (raw[j] === '+' || raw[j] === '-')) {
            expStr += raw[j++];
          }
          let digitCount = 0;
          while (j < len && raw[j] >= '0' && raw[j] <= '9') {
            expStr += raw[j++];
            digitCount++;
          }
          if (digitCount > 0) {
            numStr += expStr;
            i = j;
          }
        }

        const value = Number(numStr);
        if (Number.isNaN(value)) throw new CalculationError('Invalid number');
        tokens.push({ type: 'NUMBER', value });
        continue;
      }

      // Constants
      if (ch === 'π') {
        tokens.push({ type: 'CONST', value: Math.PI });
        i++;
        continue;
      }

      // Square root symbol
      if (ch === '√') {
        tokens.push({ type: 'FUNC', value: 'sqrt' });
        i++;
        continue;
      }

      // Square symbol
      if (ch === '²') {
        tokens.push({ type: 'SQUARE' });
        i++;
        continue;
      }

      // Percentage
      if (ch === '%') {
        tokens.push({ type: 'PERCENT' });
        i++;
        continue;
      }

      // Parentheses
      if (ch === '(') {
        tokens.push({ type: 'LPAREN' });
        i++;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: 'RPAREN' });
        i++;
        continue;
      }

      // Operators (normalized from display symbols)
      if (ch === '+' || ch === '-' || ch === '−' || ch === '*' || ch === '×' || ch === '/' || ch === '÷' || ch === '^') {
        let op = ch;
        if (ch === '−') op = '-';
        else if (ch === '×') op = '*';
        else if (ch === '÷') op = '/';
        tokens.push({ type: 'OP', value: op });
        i++;
        continue;
      }

      // Identifiers: sin, cos, tan, log, ln, sqrt, Ans, e
      if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
        let ident = '';
        while (i < len && ((raw[i] >= 'a' && raw[i] <= 'z') || (raw[i] >= 'A' && raw[i] <= 'Z'))) {
          ident += raw[i++];
        }

        if (ident === 'e') {
          tokens.push({ type: 'CONST', value: Math.E });
        } else if (ident === 'Ans') {
          tokens.push({ type: 'ANS' });
        } else if (FUNCTIONS.has(ident)) {
          tokens.push({ type: 'FUNC', value: ident });
        } else {
          throw new CalculationError('Invalid expression');
        }
        continue;
      }

      throw new CalculationError('Invalid character');
    }

    return insertImplicitMultiplication(tokens);
  }

  /**
   * Inserts '*' between adjacent factor expressions (e.g. 2(3), 2π, 2sin(30), (2)(3)).
   */
  function insertImplicitMultiplication(rawTokens) {
    if (rawTokens.length < 2) return rawTokens;

    const result = [rawTokens[0]];
    const endsValue = (t) =>
      t.type === 'NUMBER' ||
      t.type === 'CONST' ||
      t.type === 'ANS' ||
      t.type === 'RPAREN' ||
      t.type === 'PERCENT' ||
      t.type === 'SQUARE';

    const startsValue = (t) =>
      t.type === 'NUMBER' ||
      t.type === 'CONST' ||
      t.type === 'ANS' ||
      t.type === 'LPAREN' ||
      t.type === 'FUNC';

    for (let i = 1; i < rawTokens.length; i++) {
      const prev = rawTokens[i - 1];
      const curr = rawTokens[i];
      if (endsValue(prev) && startsValue(curr)) {
        result.push({ type: 'OP', value: '*' });
      }
      result.push(curr);
    }

    return result;
  }

  /**
   * Clean floating point noise to 12 significant digits and prevent -0.
   */
  function normalizeFloat(num) {
    if (!Number.isFinite(num)) return num;
    const rounded = Number(num.toPrecision(12));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /**
   * Evaluates a tokenized mathematical expression respecting exact precedence.
   */
  function evaluateExpression(expr, options = {}) {
    const angleMode = options.angleMode || 'DEG';
    const ansValue = typeof options.ans === 'number' ? options.ans : 0;

    if (!expr || !expr.trim()) return 0;

    const tokens = tokenize(expr);
    if (tokens.length === 0) return 0;

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function applyFunction(name, arg) {
      const toRad = (deg) => (deg * Math.PI) / 180;

      switch (name) {
        case 'sin': {
          if (angleMode === 'DEG') {
            const mod180 = ((arg % 180) + 180) % 180;
            if (Math.abs(mod180) < 1e-11 || Math.abs(mod180 - 180) < 1e-11) return 0;
            return normalizeFloat(Math.sin(toRad(arg)));
          }
          const res = Math.sin(arg);
          return Math.abs(res) < 1e-12 ? 0 : normalizeFloat(res);
        }

        case 'cos': {
          if (angleMode === 'DEG') {
            const mod180 = ((arg % 180) + 180) % 180;
            if (Math.abs(mod180 - 90) < 1e-11) return 0;
            return normalizeFloat(Math.cos(toRad(arg)));
          }
          const res = Math.cos(arg);
          return Math.abs(res) < 1e-12 ? 0 : normalizeFloat(res);
        }

        case 'tan': {
          if (angleMode === 'DEG') {
            const mod180 = ((arg % 180) + 180) % 180;
            if (Math.abs(mod180 - 90) < 1e-11) {
              throw new CalculationError('Undefined');
            }
            if (Math.abs(mod180) < 1e-11 || Math.abs(mod180 - 180) < 1e-11) return 0;
            return normalizeFloat(Math.tan(toRad(arg)));
          }
          if (Math.abs(Math.cos(arg)) < 1e-12) {
            throw new CalculationError('Undefined');
          }
          return normalizeFloat(Math.tan(arg));
        }

        case 'log': {
          if (arg <= 0) throw new CalculationError('Domain error');
          return normalizeFloat(Math.log10(arg));
        }

        case 'ln': {
          if (arg <= 0) throw new CalculationError('Domain error');
          return normalizeFloat(Math.log(arg));
        }

        case 'sqrt': {
          if (arg < 0) throw new CalculationError('Invalid input');
          return normalizeFloat(Math.sqrt(arg));
        }

        default:
          throw new CalculationError('Unknown function');
      }
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new CalculationError('Incomplete expression');

      if (tok.type === 'NUMBER' || tok.type === 'CONST') {
        consume();
        return tok.value;
      }

      if (tok.type === 'ANS') {
        consume();
        return ansValue;
      }

      if (tok.type === 'LPAREN') {
        consume();
        if (peek() && peek().type === 'RPAREN') {
          throw new CalculationError('Invalid expression');
        }
        const inner = parseExpr();
        if (!peek() || peek().type !== 'RPAREN') {
          throw new CalculationError('Missing parenthesis');
        }
        consume();
        return inner;
      }

      if (tok.type === 'FUNC') {
        const fnName = tok.value;
        consume();
        let arg;
        if (peek() && peek().type === 'LPAREN') {
          consume();
          if (peek() && peek().type === 'RPAREN') {
            throw new CalculationError('Invalid input');
          }
          arg = parseExpr();
          if (!peek() || peek().type !== 'RPAREN') {
            throw new CalculationError('Missing parenthesis');
          }
          consume();
        } else {
          // Allows compact inputs such as √81
          arg = parseUnary();
        }
        return applyFunction(fnName, arg);
      }

      throw new CalculationError('Invalid expression');
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && (peek().type === 'PERCENT' || peek().type === 'SQUARE')) {
        const tok = consume();
        if (tok.type === 'PERCENT') {
          val = val / 100;
        } else {
          val = val * val;
        }
      }
      return val;
    }

    function parsePower() {
      const base = parsePostfix();
      if (peek() && peek().type === 'OP' && peek().value === '^') {
        consume();
        const exponent = parseUnary();
        const res = Math.pow(base, exponent);
        if (Number.isNaN(res)) throw new CalculationError('Invalid operation');
        if (!Number.isFinite(res)) throw new CalculationError('Number too large');
        return res;
      }
      return base;
    }

    function parseUnary() {
      const tok = peek();
      if (tok && tok.type === 'OP' && tok.value === '+') {
        consume();
        return parseUnary();
      }
      if (tok && tok.type === 'OP' && tok.value === '-') {
        consume();
        return -parseUnary();
      }
      return parsePower();
    }

    function parseTerm() {
      let left = parseUnary();
      while (peek() && peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') {
          left = left * right;
        } else {
          if (right === 0) throw new CalculationError('Cannot divide by zero');
          left = left / right;
        }
      }
      return left;
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    const rawResult = parseExpr();

    if (pos < tokens.length) {
      throw new CalculationError('Invalid expression');
    }

    if (Number.isNaN(rawResult)) {
      throw new CalculationError('Invalid operation');
    }

    if (!Number.isFinite(rawResult)) {
      throw new CalculationError('Number too large');
    }

    return normalizeFloat(rawResult);
  }

  /**
   * Formats a clean numeric value for prominent display (with commas or scientific E).
   */
  function formatDisplayNumber(num) {
    if (!Number.isFinite(num)) return 'Number too large';
    const clean = normalizeFloat(num);
    if (clean === 0) return '0';

    const abs = Math.abs(clean);
    if (abs >= 1e12 || abs < 1e-7) {
      return clean.toExponential(9).replace(/\.?0+e/, 'E').replace('e', 'E');
    }

    const str = clean.toString();
    const parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  /**
   * Formats a numeric value for re-insertion into an expression (no commas).
   */
  function formatRawNumber(num) {
    const clean = normalizeFloat(num);
    if (clean === 0) return '0';
    const abs = Math.abs(clean);
    if (abs >= 1e12 || abs < 1e-7) {
      return clean.toExponential(10).replace(/\.?0+e/, 'E').replace('e', 'E');
    }
    return clean.toString();
  }

  /* ========================================================================
     2. APPLICATION STATE & STORAGE
     ======================================================================== */

  const STORAGE_HISTORY_KEY = 'calc_history_v1';
  const STORAGE_ANGLE_KEY = 'calc_angle_v1';
  const MAX_HISTORY = 10;

  const state = {
    expression: '',
    previousLine: '',
    resultText: '0',
    isPreview: false,
    hasEvaluated: false,
    hasError: false,
    lastAnswer: 0,
    angleMode: 'DEG',
    scientificOpen: false,
    historyOpen: false,
    history: []
  };

  /* ========================================================================
     3. CACHED DOM REFERENCES (BROWSER ONLY)
     ======================================================================== */

  function initApp() {
    const dom = {
      calculatorShell: document.getElementById('calculatorShell'),
      calcDisplay: document.getElementById('calcDisplay'),
      previousDisplay: document.getElementById('previousDisplay'),
      expressionDisplay: document.getElementById('expressionDisplay'),
      resultDisplay: document.getElementById('resultDisplay'),
      keypadContainer: document.getElementById('keypadContainer'),
      scientificPad: document.getElementById('scientificPad'),
      sciToggleBtn: document.getElementById('sciToggleBtn'),
      angleBadge: document.getElementById('angleBadge'),
      angleToggleBtn: document.getElementById('angleToggleBtn'),
      installAppBtn: document.getElementById('installAppBtn'),
      historyToggleBtn: document.getElementById('historyToggleBtn'),
      historyCount: document.getElementById('historyCount'),
      historyPanel: document.getElementById('historyPanel'),
      historyList: document.getElementById('historyList'),
      historyEmpty: document.getElementById('historyEmpty'),
      clearHistoryBtn: document.getElementById('clearHistoryBtn'),
      closeHistoryBtn: document.getElementById('closeHistoryBtn'),
      clearBtn: document.getElementById('clearBtn'),
      backspaceBtn: document.getElementById('backspaceBtn'),
      equalsBtn: document.getElementById('equalsBtn')
    };

    /* --------------------------------------------------------------------
       DISPLAY RENDERER (Minimal DOM updates, plain textContent, zero lag)
       -------------------------------------------------------------------- */
    let lastExprLength = 0;

    function applyResultSizing(text, isError) {
      const el = dom.resultDisplay;
      el.classList.remove('is-medium', 'is-compact', 'is-error');
      if (isError) {
        el.classList.add('is-error');
        return;
      }
      const len = text.length;
      if (len > 15) el.classList.add('is-compact');
      else if (len > 10) el.classList.add('is-medium');
    }

    function updateDisplay() {
      dom.previousDisplay.textContent = state.previousLine;
      dom.expressionDisplay.textContent = state.expression
        ? (state.hasEvaluated ? state.expression + ' =' : state.expression)
        : '0';

      if (state.expression.length > 22 || state.expression.length < lastExprLength) {
        dom.expressionDisplay.scrollLeft = dom.expressionDisplay.scrollWidth;
      }
      lastExprLength = state.expression.length;

      dom.calcDisplay.classList.toggle('has-error', state.hasError);
      dom.resultDisplay.classList.toggle('is-preview', state.isPreview && !state.hasError);
      dom.resultDisplay.textContent = state.resultText;
      applyResultSizing(state.resultText, state.hasError);
    }

    /**
     * Updates the live result preview without flashing errors on incomplete input.
     */
    function refreshPreview() {
      if (!state.expression) {
        state.resultText = '0';
        state.isPreview = false;
        state.hasError = false;
        updateDisplay();
        return;
      }

      // Check whether expression is a plain single number or complex calculation
      const isSimpleNumber = /^-?\d*\.?\d*(E[+-]?\d+)?$/.test(state.expression);
      if (isSimpleNumber) {
        if (state.expression === '-' || state.expression === '-.') {
          state.resultText = state.expression;
        } else {
          const val = Number(state.expression);
          state.resultText = Number.isNaN(val) ? state.expression : formatDisplayNumber(val);
        }
        state.isPreview = false;
        state.hasError = false;
        updateDisplay();
        return;
      }

      // Only preview complete, valid expressions; auto-close open parens for preview
      const balanced = balanceParentheses(state.expression);
      try {
        const val = evaluateExpression(balanced, {
          angleMode: state.angleMode,
          ans: state.lastAnswer
        });
        state.resultText = formatDisplayNumber(val);
        state.isPreview = true;
      } catch (_) {
        // Hold steady while user is mid-expression (e.g., "10 + ")
        state.isPreview = true;
      }
      state.hasError = false;
      updateDisplay();
    }

    function balanceParentheses(expr) {
      let openCount = 0;
      for (let i = 0; i < expr.length; i++) {
        if (expr[i] === '(') openCount++;
        else if (expr[i] === ')' && openCount > 0) openCount--;
      }
      return openCount > 0 ? expr + ')'.repeat(openCount) : expr;
    }

    /* --------------------------------------------------------------------
       INPUT HANDLERS
       -------------------------------------------------------------------- */
    const BINARY_OPS = new Set(['+', '−', '×', '÷', '^']);
    const OP_DISPLAY = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };

    function endsWithValue(expr) {
      if (!expr) return false;
      const last = expr[expr.length - 1];
      return (last >= '0' && last <= '9') || last === ')' || last === 'π' || last === 'e' || last === '%' || last === '²' || expr.endsWith('Ans');
    }

    function resetIfEvaluatedOrError() {
      if (state.hasError) {
        state.expression = '';
        state.hasError = false;
      }
      if (state.hasEvaluated) {
        if (state.expression) {
          state.previousLine = `${state.expression} = ${state.resultText}`;
        }
        state.expression = '';
        state.hasEvaluated = false;
      }
    }

    function handleDigit(digit) {
      resetIfEvaluatedOrError();

      const expr = state.expression;
      // Avoid leading zero stacking such as "07"
      if (expr === '0' || /(?:^|[+\−×÷^(])0$/.test(expr)) {
        state.expression = expr.slice(0, -1) + digit;
      } else if (expr.endsWith(')') || expr.endsWith('²') || expr.endsWith('%') || expr.endsWith('Ans')) {
        state.expression += '×' + digit;
      } else {
        state.expression += digit;
      }
      refreshPreview();
    }

    function handleDecimal() {
      resetIfEvaluatedOrError();

      const expr = state.expression;
      if (expr.endsWith(')') || expr.endsWith('π') || expr.endsWith('e') || expr.endsWith('²') || expr.endsWith('%') || expr.endsWith('Ans')) {
        state.expression += '×0.';
        refreshPreview();
        return;
      }

      // Extract current numeric token after last operator or opening parenthesis
      const match = expr.match(/(?:^|[+\−×÷^(\s√])([^+\−×÷^(\s√]*)$/);
      const currentSegment = match ? match[1] : expr;

      if (currentSegment.includes('.')) return; // Ignore duplicate decimal point

      if (!currentSegment) {
        state.expression += '0.';
      } else {
        state.expression += '.';
      }
      refreshPreview();
    }

    function handleOperator(rawOp) {
      const opChar = OP_DISPLAY[rawOp] || rawOp;

      if (state.hasError) {
        state.expression = '';
        state.hasError = false;
      }

      if (state.hasEvaluated) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
        state.expression = formatRawNumber(state.lastAnswer);
        state.hasEvaluated = false;
      }

      if (!state.expression) {
        if (opChar === '−') {
          state.expression = '-';
          refreshPreview();
        } else {
          state.expression = '0' + opChar;
          refreshPreview();
        }
        return;
      }

      const last = state.expression[state.expression.length - 1];

      if (state.expression === '-') {
        return;
      }

      if (last === '(') {
        if (opChar === '−') {
          state.expression += '-';
          refreshPreview();
        }
        return;
      }

      if (BINARY_OPS.has(last) || last === '-') {
        // Allow unary minus after ×, ÷, or ^ (e.g., 2 × -3)
        if (opChar === '−' && (last === '×' || last === '÷' || last === '^')) {
          state.expression += '-';
        } else if (last === '-' && state.expression.length >= 2 && BINARY_OPS.has(state.expression[state.expression.length - 2])) {
          // Do not overwrite negative operator with a binary operator after '×-'
          return;
        } else {
          state.expression = state.expression.slice(0, -1) + opChar;
        }
      } else {
        state.expression += opChar;
      }

      refreshPreview();
    }

    function handlePercent() {
      if (state.hasError) return;
      if (state.hasEvaluated) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
        state.expression = formatRawNumber(state.lastAnswer);
        state.hasEvaluated = false;
      }
      if (endsWithValue(state.expression)) {
        state.expression += '%';
        refreshPreview();
      }
    }

    function handleSquare() {
      if (state.hasError) return;
      if (state.hasEvaluated) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
        const raw = formatRawNumber(state.lastAnswer);
        state.expression = state.lastAnswer < 0 ? `(${raw})²` : `${raw}²`;
        state.hasEvaluated = false;
        refreshPreview();
        return;
      }
      if (endsWithValue(state.expression)) {
        state.expression += '²';
        refreshPreview();
      }
    }

    function handleReciprocal() {
      if (state.hasError) {
        state.expression = '1÷(';
        state.hasError = false;
        refreshPreview();
        return;
      }
      if (state.hasEvaluated) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
        const raw = formatRawNumber(state.lastAnswer);
        state.expression = `1÷(${raw})`;
        state.hasEvaluated = false;
        refreshPreview();
        return;
      }

      if (!state.expression || !endsWithValue(state.expression)) {
        state.expression += '1÷(';
      } else {
        // Wrap trailing simple number/constant into 1÷(operand)
        const m = state.expression.match(/(\d*\.?\d+(?:E[+-]?\d+)?|π|e|Ans)$/);
        if (m) {
          const start = state.expression.length - m[0].length;
          state.expression = state.expression.slice(0, start) + `1÷(${m[0]})`;
        } else {
          state.expression = `1÷(${state.expression})`;
        }
      }
      refreshPreview();
    }

    function handleNegate() {
      if (state.hasError) {
        state.hasError = false;
        state.expression = '';
      }

      if (state.hasEvaluated) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
        state.lastAnswer = -state.lastAnswer;
        state.expression = formatRawNumber(state.lastAnswer);
        state.resultText = formatDisplayNumber(state.lastAnswer);
        state.hasEvaluated = false;
        state.isPreview = false;
        updateDisplay();
        return;
      }

      const expr = state.expression;
      if (!expr) {
        state.expression = '-';
        refreshPreview();
        return;
      }

      if (expr === '-') {
        state.expression = '';
        refreshPreview();
        return;
      }

      // Unwrap (-num) back to num
      const wrappedMatch = expr.match(/\(-(\d*\.?\d+(?:E[+-]?\d+)?|π|e)\)$/);
      if (wrappedMatch) {
        const start = expr.length - wrappedMatch[0].length;
        state.expression = expr.slice(0, start) + wrappedMatch[1];
        refreshPreview();
        return;
      }

      // Standalone leading negative (-5 -> 5)
      if (/^-(\d*\.?\d+(?:E[+-]?\d+)?|π|e)$/.test(expr)) {
        state.expression = expr.slice(1);
        refreshPreview();
        return;
      }

      // Standalone leading positive (5 -> -5)
      if (/^(\d*\.?\d+(?:E[+-]?\d+)?|π|e)$/.test(expr)) {
        state.expression = '-' + expr;
        refreshPreview();
        return;
      }

      // Trailing operand after operator -> wrap in (-operand)
      const tailMatch = expr.match(/([+\−×÷^(])(\d*\.?\d+(?:E[+-]?\d+)?|π|e)$/);
      if (tailMatch) {
        const start = expr.length - tailMatch[2].length;
        state.expression = expr.slice(0, start) + `(-${tailMatch[2]})`;
        refreshPreview();
        return;
      }

      // Toggle at tail operator
      if (expr.endsWith('(-')) {
        state.expression = expr.slice(0, -2);
      } else {
        state.expression += '(-';
      }
      refreshPreview();
    }

    function handleFunction(fnName) {
      resetIfEvaluatedOrError();
      const token = fnName === 'sqrt' ? '√(' : `${fnName}(`;
      if (endsWithValue(state.expression)) {
        state.expression += '×' + token;
      } else {
        state.expression += token;
      }
      refreshPreview();
    }

    function handleConstant(sym) {
      resetIfEvaluatedOrError();
      if (endsWithValue(state.expression)) {
        state.expression += '×' + sym;
      } else {
        state.expression += sym;
      }
      refreshPreview();
    }

    function handleParenthesis(paren) {
      resetIfEvaluatedOrError();

      if (paren === '(') {
        if (endsWithValue(state.expression)) {
          state.expression += '×(';
        } else {
          state.expression += '(';
        }
        refreshPreview();
        return;
      }

      // Allow ')' only if there is an unmatched '(' and preceding token is valid
      let balance = 0;
      for (let i = 0; i < state.expression.length; i++) {
        if (state.expression[i] === '(') balance++;
        else if (state.expression[i] === ')') balance--;
      }
      if (balance > 0 && endsWithValue(state.expression)) {
        state.expression += ')';
        refreshPreview();
      }
    }

    function handleAns() {
      resetIfEvaluatedOrError();
      if (endsWithValue(state.expression)) {
        state.expression += '×Ans';
      } else {
        state.expression += 'Ans';
      }
      refreshPreview();
    }

    function handleBackspace() {
      if (state.hasError) {
        handleClear();
        return;
      }

      if (state.hasEvaluated) {
        state.hasEvaluated = false;
      }

      const expr = state.expression;
      if (!expr) {
        state.resultText = '0';
        state.isPreview = false;
        updateDisplay();
        return;
      }

      // Remove multi-character tokens atomically
      const fnMatch = expr.match(/(?:sin\(|cos\(|tan\(|log\(|ln\(|sqrt\(|√\(|Ans)$/);
      if (fnMatch) {
        state.expression = expr.slice(0, -fnMatch[0].length);
      } else {
        state.expression = expr.slice(0, -1);
      }

      refreshPreview();
    }

    function handleClear() {
      if (state.hasEvaluated && state.expression && !state.hasError) {
        state.previousLine = `${state.expression} = ${state.resultText}`;
      }
      state.expression = '';
      state.resultText = '0';
      state.isPreview = false;
      state.hasEvaluated = false;
      state.hasError = false;
      updateDisplay();
    }

    function handleEquals() {
      if (state.hasError || state.hasEvaluated) return;
      if (!state.expression) {
        state.resultText = '0';
        state.isPreview = false;
        updateDisplay();
        return;
      }

      const finalExpr = balanceParentheses(state.expression);

      try {
        const value = evaluateExpression(finalExpr, {
          angleMode: state.angleMode,
          ans: state.lastAnswer
        });
        const formatted = formatDisplayNumber(value);

        state.expression = finalExpr;
        state.lastAnswer = value;
        state.resultText = formatted;
        state.isPreview = false;
        state.hasEvaluated = true;
        state.hasError = false;

        addHistoryEntry(finalExpr, formatted, value);
        updateDisplay();
      } catch (err) {
        state.hasError = true;
        state.isPreview = false;
        state.resultText = err instanceof CalculationError ? err.message : 'Invalid expression';
        updateDisplay();
      }
    }

    /* --------------------------------------------------------------------
       HISTORY PERSISTENCE & RENDERING
       -------------------------------------------------------------------- */
    function loadPersistedState() {
      try {
        const savedAngle = localStorage.getItem(STORAGE_ANGLE_KEY);
        if (savedAngle === 'DEG' || savedAngle === 'RAD') {
          state.angleMode = savedAngle;
        }
        const savedHistory = localStorage.getItem(STORAGE_HISTORY_KEY);
        if (savedHistory) {
          const parsed = JSON.parse(savedHistory);
          if (Array.isArray(parsed)) {
            state.history = parsed.slice(0, MAX_HISTORY);
          }
        }
      } catch (_) {
        state.history = [];
      }
    }

    function persistHistory() {
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(state.history));
      } catch (_) {
        // Ignore storage quota restrictions
      }
    }

    function addHistoryEntry(expression, formattedResult, rawValue) {
      state.history.unshift({
        expression,
        result: formattedResult,
        raw: rawValue
      });
      if (state.history.length > MAX_HISTORY) {
        state.history.length = MAX_HISTORY;
      }
      persistHistory();
      renderHistory();
    }

    function clearHistory() {
      if (state.history.length === 0) return;
      state.history = [];
      persistHistory();
      renderHistory();
    }

    function renderHistory() {
      const count = state.history.length;

      dom.historyCount.textContent = String(count);
      dom.historyCount.hidden = count === 0;
      dom.clearHistoryBtn.disabled = count === 0;
      dom.historyEmpty.hidden = count > 0;

      // Rebuild only up to 10 simple list nodes via DocumentFragment
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const entry = state.history[i];
        const li = document.createElement('li');
        li.className = 'history-item';
        li.dataset.index = String(i);
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');

        const exprDiv = document.createElement('div');
        exprDiv.className = 'history-item-expr';
        exprDiv.textContent = entry.expression + ' =';

        const resDiv = document.createElement('div');
        resDiv.className = 'history-item-result';
        resDiv.textContent = entry.result;

        li.appendChild(exprDiv);
        li.appendChild(resDiv);
        frag.appendChild(li);
      }

      dom.historyList.textContent = '';
      dom.historyList.appendChild(frag);
    }

    function reuseHistoryItem(index) {
      const item = state.history[index];
      if (!item) return;

      const numericVal = typeof item.raw === 'number'
        ? item.raw
        : Number(String(item.result).replace(/,/g, ''));

      if (state.hasEvaluated || state.hasError) {
        state.expression = '';
        state.hasEvaluated = false;
        state.hasError = false;
      }

      const rawStr = Number.isFinite(numericVal) ? formatRawNumber(numericVal) : String(item.result).replace(/,/g, '');
      if (endsWithValue(state.expression)) {
        state.expression += '×' + rawStr;
      } else {
        state.expression += rawStr;
      }

      state.lastAnswer = Number.isFinite(numericVal) ? numericVal : state.lastAnswer;
      refreshPreview();
    }

    /* --------------------------------------------------------------------
       MODE & PANEL TOGGLES
       -------------------------------------------------------------------- */
    function toggleScientificMode() {
      state.scientificOpen = !state.scientificOpen;
      dom.calculatorShell.classList.toggle('is-scientific', state.scientificOpen);
      dom.scientificPad.hidden = !state.scientificOpen;
      dom.angleBadge.hidden = !state.scientificOpen;
      dom.sciToggleBtn.setAttribute('aria-expanded', String(state.scientificOpen));
    }

    function toggleAngleMode() {
      state.angleMode = state.angleMode === 'DEG' ? 'RAD' : 'DEG';
      dom.angleBadge.textContent = state.angleMode;
      dom.angleToggleBtn.textContent = state.angleMode;
      try {
        localStorage.setItem(STORAGE_ANGLE_KEY, state.angleMode);
      } catch (_) {}

      if (state.expression && !state.hasError) {
        if (state.hasEvaluated) {
          state.hasEvaluated = false;
          handleEquals();
        } else {
          refreshPreview();
        }
      }
    }

    function toggleHistoryPanel(forceState) {
      state.historyOpen = typeof forceState === 'boolean' ? forceState : !state.historyOpen;
      dom.historyPanel.hidden = !state.historyOpen;
      dom.historyToggleBtn.setAttribute('aria-expanded', String(state.historyOpen));
    }

    /* --------------------------------------------------------------------
       EVENT DELEGATION & KEYBOARD HANDLER
       -------------------------------------------------------------------- */
    function handleKeypadClick(e) {
      const keyBtn = e.target.closest('.key');
      if (!keyBtn) return;

      if (keyBtn.dataset.digit !== undefined) {
        handleDigit(keyBtn.dataset.digit);
      } else if (keyBtn.dataset.op !== undefined) {
        handleOperator(keyBtn.dataset.op);
      } else if (keyBtn.dataset.func !== undefined) {
        handleFunction(keyBtn.dataset.func);
      } else if (keyBtn.dataset.const !== undefined) {
        handleConstant(keyBtn.dataset.const);
      } else if (keyBtn.dataset.insert !== undefined) {
        handleParenthesis(keyBtn.dataset.insert);
      } else if (keyBtn.dataset.action !== undefined) {
        switch (keyBtn.dataset.action) {
          case 'decimal': handleDecimal(); break;
          case 'clear': handleClear(); break;
          case 'backspace': handleBackspace(); break;
          case 'percent': handlePercent(); break;
          case 'negate': handleNegate(); break;
          case 'equals': handleEquals(); break;
          case 'square': handleSquare(); break;
          case 'reciprocal': handleReciprocal(); break;
          case 'ans': handleAns(); break;
          case 'toggle-angle': toggleAngleMode(); break;
        }
      }
    }

    function handleKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;

      if (key >= '0' && key <= '9') {
        e.preventDefault();
        handleDigit(key);
        return;
      }

      switch (key) {
        case '.':
        case ',':
          e.preventDefault();
          handleDecimal();
          break;
        case '+':
        case '-':
        case '*':
        case '/':
        case '^':
          e.preventDefault();
          handleOperator(key);
          break;
        case '%':
          e.preventDefault();
          handlePercent();
          break;
        case '(':
        case ')':
          e.preventDefault();
          handleParenthesis(key);
          break;
        case 'Enter':
        case '=':
          e.preventDefault();
          handleEquals();
          break;
        case 'Backspace':
          e.preventDefault();
          handleBackspace();
          break;
        case 'Escape':
        case 'Delete':
          e.preventDefault();
          handleClear();
          break;
      }
    }

    /* --------------------------------------------------------------------
       BOOT SEQUENCE (Single Listeners, Zero Duplicates)
       -------------------------------------------------------------------- */
    loadPersistedState();

    dom.angleBadge.textContent = state.angleMode;
    dom.angleToggleBtn.textContent = state.angleMode;

    if (state.history.length > 0) {
      state.previousLine = `${state.history[0].expression} = ${state.history[0].result}`;
      const prevRaw = Number(state.history[0].raw);
      if (Number.isFinite(prevRaw)) state.lastAnswer = prevRaw;
    }

    renderHistory();
    updateDisplay();

    // Event bindings
    dom.keypadContainer.addEventListener('click', handleKeypadClick);
    dom.sciToggleBtn.addEventListener('click', toggleScientificMode);
    dom.historyToggleBtn.addEventListener('click', () => toggleHistoryPanel());
    dom.closeHistoryBtn.addEventListener('click', () => toggleHistoryPanel(false));
    dom.clearHistoryBtn.addEventListener('click', clearHistory);

    dom.historyList.addEventListener('click', (e) => {
      const itemEl = e.target.closest('.history-item');
      if (itemEl) reuseHistoryItem(Number(itemEl.dataset.index));
    });

    dom.historyList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const itemEl = e.target.closest('.history-item');
        if (itemEl) {
          e.preventDefault();
          reuseHistoryItem(Number(itemEl.dataset.index));
        }
      }
    });

    document.addEventListener('keydown', handleKeyDown);

    /* --------------------------------------------------------------------
       PWA INSTALL PROMPT & SERVICE WORKER REGISTRATION
       -------------------------------------------------------------------- */
    let deferredInstallPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (dom.installAppBtn && !window.matchMedia('(display-mode: standalone)').matches) {
        dom.installAppBtn.hidden = false;
      }
    });

    if (dom.installAppBtn) {
      dom.installAppBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        if (outcome === 'accepted') {
          dom.installAppBtn.hidden = true;
        }
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (dom.installAppBtn) dom.installAppBtn.hidden = true;
    });

    if ('serviceWorker' in navigator && window.isSecureContext) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  // Expose parser for Node.js verification while remaining browser-ready
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { evaluateExpression, formatDisplayNumber, CalculationError };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }
})();
