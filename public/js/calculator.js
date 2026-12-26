/**
 * OliveCalc Safe Arithmetic Engine (NO eval() / NO new Function())
 * Supports +, -, *, /, decimals, unary negative numbers, precedence,
 * clear, backspace, division-by-zero error, and overflow protection.
 */
(function (root) {
  var MAX_ABS = 1e12;
  var MAX_INPUT_LEN = 24;

  function createCalculator() {
    return {
      expression: '',
      display: '0',
      justEvaluated: false,
      error: false
    };
  }

  function isOperator(ch) {
    return ch === '+' || ch === '-' || ch === '*' || ch === '/';
  }

  function tokenize(expr) {
    var tokens = [];
    var i = 0;
    var len = expr.length;
    while (i < len) {
      var ch = expr.charAt(i);
      if (ch === ' ') {
        i += 1;
        continue;
      }
      var isUnaryMinus = (ch === '-') && (
        tokens.length === 0 ||
        tokens[tokens.length - 1].type === 'op'
      );
      if ((ch >= '0' && ch <= '9') || ch === '.' || isUnaryMinus) {
        var numStr = ch;
        var dotSeen = (ch === '.');
        i += 1;
        while (i < len) {
          var next = expr.charAt(i);
          if (next >= '0' && next <= '9') {
            numStr += next;
            i += 1;
          } else if (next === '.' && !dotSeen) {
            dotSeen = true;
            numStr += next;
            i += 1;
          } else {
            break;
          }
        }
        if (numStr === '-' || numStr === '.' || numStr === '-.') {
          return { error: 'Syntax Error' };
        }
        var val = parseFloat(numStr);
        if (isNaN(val) || !isFinite(val)) {
          return { error: 'Overflow' };
        }
        tokens.push({ type: 'num', value: val });
      } else if (isOperator(ch)) {
        tokens.push({ type: 'op', value: ch });
        i += 1;
      } else {
        return { error: 'Syntax Error' };
      }
    }
    return { tokens: tokens };
  }

  function precedence(op) {
    if (op === '*' || op === '/') { return 2; }
    if (op === '+' || op === '-') { return 1; }
    return 0;
  }

  function applyOp(a, b, op) {
    if (op === '+') { return a + b; }
    if (op === '-') { return a - b; }
    if (op === '*') { return a * b; }
    if (op === '/') {
      if (b === 0) {
        return { error: 'Math Error' };
      }
      return a / b;
    }
    return { error: 'Syntax Error' };
  }

  function evaluateExpression(expr) {
    if (!expr || !expr.trim()) {
      return { value: 0, formatted: '0' };
    }
    // Strip trailing operator gracefully
    var clean = expr.replace(/[\s+\-*/]+$/, '');
    if (!clean) {
      return { value: 0, formatted: '0' };
    }

    var parsed = tokenize(clean);
    if (parsed.error) { return { error: parsed.error }; }
    var tokens = parsed.tokens;
    if (tokens.length === 0) { return { value: 0, formatted: '0' }; }

    var values = [];
    var ops = [];
    var i;

    for (i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      if (tok.type === 'num') {
        values.push(tok.value);
      } else {
        while (ops.length > 0 && precedence(ops[ops.length - 1]) >= precedence(tok.value)) {
          if (values.length < 2) { return { error: 'Syntax Error' }; }
          var b1 = values.pop();
          var a1 = values.pop();
          var r1 = applyOp(a1, b1, ops.pop());
          if (r1 && typeof r1 === 'object' && r1.error) { return r1; }
          values.push(r1);
        }
        ops.push(tok.value);
      }
    }

    while (ops.length > 0) {
      if (values.length < 2) { return { error: 'Syntax Error' }; }
      var b2 = values.pop();
      var a2 = values.pop();
      var r2 = applyOp(a2, b2, ops.pop());
      if (r2 && typeof r2 === 'object' && r2.error) { return r2; }
      values.push(r2);
    }

    if (values.length !== 1) {
      return { error: 'Syntax Error' };
    }

    var finalVal = values[0];
    if (!isFinite(finalVal) || isNaN(finalVal)) {
      return { error: 'Overflow' };
    }
    if (Math.abs(finalVal) > MAX_ABS) {
      return { error: 'Overflow' };
    }

    // Clean floating-point noise like 0.1 + 0.2 = 0.30000000000000004
    if (Math.abs(finalVal) < 1e-12) {
      finalVal = 0;
    } else {
      finalVal = parseFloat(finalVal.toPrecision(10));
    }

    return { value: finalVal, formatted: String(finalVal) };
  }

  function inputDigit(calc, digit) {
    if (calc.error) {
      calc.expression = '';
      calc.display = '0';
      calc.error = false;
    }
    if (calc.justEvaluated) {
      calc.expression = '';
      calc.justEvaluated = false;
    }
    if (calc.expression.length >= MAX_INPUT_LEN) {
      return calc;
    }
    if (digit === '.') {
      var m = calc.expression.match(/([0-9.]*)$/);
      if (m && m[1].indexOf('.') !== -1) {
        return calc;
      }
      if (!m || m[1] === '') {
        calc.expression += '0.';
      } else {
        calc.expression += '.';
      }
    } else {
      if (calc.expression === '0') {
        calc.expression = digit;
      } else {
        calc.expression += digit;
      }
    }
    calc.display = formatForDisplay(calc.expression);
    return calc;
  }

  function inputOperator(calc, op) {
    if (!isOperator(op)) { return calc; }
    if (calc.error) {
      calc.expression = '0';
      calc.error = false;
    }
    if (calc.justEvaluated) {
      calc.expression = calc.display;
      calc.justEvaluated = false;
    }
    if (calc.expression === '') {
      if (op === '-') {
        calc.expression = '-';
        calc.display = '-';
        return calc;
      }
      calc.expression = '0';
    }
    var last = calc.expression.charAt(calc.expression.length - 1);
    if (isOperator(last)) {
      if (op === '-' && last !== '-') {
        calc.expression += '-';
      } else {
        calc.expression = calc.expression.slice(0, -1) + op;
      }
    } else {
      calc.expression += op;
    }
    calc.display = formatForDisplay(calc.expression);
    return calc;
  }

  function backspace(calc) {
    if (calc.error || calc.justEvaluated) {
      return clearAll(calc);
    }
    if (calc.expression.length > 0) {
      calc.expression = calc.expression.slice(0, -1);
    }
    calc.display = calc.expression ? formatForDisplay(calc.expression) : '0';
    return calc;
  }

  function clearAll(calc) {
    calc.expression = '';
    calc.display = '0';
    calc.justEvaluated = false;
    calc.error = false;
    return calc;
  }

  function calculate(calc) {
    if (calc.error) { return calc; }
    var res = evaluateExpression(calc.expression);
    if (res.error) {
      calc.display = res.error;
      calc.error = true;
      calc.justEvaluated = false;
    } else {
      calc.display = res.formatted;
      calc.justEvaluated = true;
    }
    return calc;
  }

  function formatForDisplay(expr) {
    return expr.replace(/\*/g, '\u00d7').replace(/\//g, '\u00f7');
  }

  var api = {
    createCalculator: createCalculator,
    evaluateExpression: evaluateExpression,
    inputDigit: inputDigit,
    inputOperator: inputOperator,
    backspace: backspace,
    clearAll: clearAll,
    calculate: calculate,
    formatForDisplay: formatForDisplay
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OliveCalcEngine = api;
  }
})(typeof window !== 'undefined' ? window : this);
