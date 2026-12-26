var assert = require('assert');
var calc = require('../public/js/calculator.js');

var tests = [
  ['Addition', '2+3', '5'],
  ['Subtraction', '9-4', '5'],
  ['Multiplication', '6*7', '42'],
  ['Division', '20/4', '5'],
  ['Precedence (* before +)', '2+3*4', '14'],
  ['Precedence (/ before -)', '10-8/2', '6'],
  ['Decimal precision (0.1+0.2)', '0.1+0.2', '0.3'],
  ['Negative leading operand', '-5+8', '3'],
  ['Negative second operand', '6*-2', '-12'],
  ['Division by zero', '5/0', null, 'Math Error'],
  ['Overflow', '999999999*999999999', null, 'Overflow'],
  ['Empty expression', '', '0'],
  ['Trailing operator stripped', '12+', '12']
];

var passed = 0;
tests.forEach(function (t) {
  var res = calc.evaluateExpression(t[1]);
  if (t[3]) {
    assert.strictEqual(res.error, t[3], t[0] + ' expected error ' + t[3] + ', got ' + JSON.stringify(res));
  } else {
    assert.strictEqual(res.formatted, t[2], t[0] + ' expected ' + t[2] + ', got ' + JSON.stringify(res));
  }
  passed += 1;
});

// Interactive state machine tests (digit, decimal, operator, backspace, clear)
var c = calc.createCalculator();
calc.inputDigit(c, '1');
calc.inputDigit(c, '2');
calc.inputDigit(c, '.');
calc.inputDigit(c, '5');
calc.inputOperator(c, '+');
calc.inputDigit(c, '3');
calc.calculate(c);
assert.strictEqual(c.display, '15.5');
passed += 1;

calc.clearAll(c);
assert.strictEqual(c.display, '0');
calc.inputDigit(c, '9');
calc.inputDigit(c, '8');
calc.backspace(c);
assert.strictEqual(c.display, '9');
passed += 1;

// Multi-tap / secret sequence check
var kp = require('../public/js/keypad.js').createKeypadController('2985');
var keypadMod = require('../public/js/keypad.js');
assert.strictEqual(keypadMod.pushSecretChar(kp, '2'), false);
assert.strictEqual(keypadMod.pushSecretChar(kp, '9'), false);
assert.strictEqual(keypadMod.pushSecretChar(kp, '8'), false);
assert.strictEqual(keypadMod.pushSecretChar(kp, '5'), true);
passed += 1;

// Pagination check
var ai = require('../public/js/ai-interface.js');
var longReply = 'Step 1: Factor x^2 - 9 = (x-3)(x+3). Step 2: Set each factor to zero. Step 3: x = 3 or x = -3. Final Answer: x = 3, -3. Verify by plugging back into the original quadratic equation to confirm both roots yield zero.';
var pages = ai.paginateText(longReply);
assert.ok(pages.length >= 2, 'Long reply should paginate into 2+ pages');
passed += 1;

// Secret code 2985 entered on calculator stays in expression until Enter/=
calc.clearAll(c);
calc.inputDigit(c, '2');
calc.inputDigit(c, '9');
calc.inputDigit(c, '8');
calc.inputDigit(c, '5');
assert.strictEqual(c.expression, '2985');
assert.strictEqual(c.display, '2985');
passed += 1;

console.log('PASS calculator & keypad tests: ' + passed + '/' + passed);
