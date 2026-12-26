/**
 * OliveCalc Keypad Module
 * - Tracks confirmed vs unverified keys for itel IT9310 Cloud Phone
 * - Never blocks default Arrow key navigation
 * - Configurable secret sequence to open hidden AI menu (default: "2580")
 * - Feature-phone multi-tap text entry helper (2=ABC ... 9=WXYZ, 0=space)
 */
(function (root) {
  var MULTI_TAP_MAP = {
    '1': '.,?+-=*/()',
    '2': 'abc',
    '3': 'def',
    '4': 'ghi',
    '5': 'jkl',
    '6': 'mno',
    '7': 'pqrs',
    '8': 'tuv',
    '9': 'wxyz',
    '0': ' 0'
  };

  function createKeypadController(secretSeq) {
    return {
      confirmedKeys: ['ArrowDown'],
      secretSequence: secretSeq || '2580',
      buffer: '',
      keyLog: [],
      lastKey: null,
      multiTap: {
        upperCase: false,
        lastKey: '',
        lastTime: 0,
        cycleIdx: 0,
        timeoutMs: 850
      }
    };
  }

  function recordKeyEvent(ctrl, ev) {
    var key = (typeof ev.key !== 'undefined' && ev.key !== '') ? ev.key : '(empty)';
    var code = (typeof ev.code !== 'undefined' && ev.code !== '') ? ev.code : '(none)';
    var kc = (typeof ev.keyCode === 'number') ? ev.keyCode : 0;

    ctrl.lastKey = { key: key, code: code, keyCode: kc };
    ctrl.keyLog.unshift('k="' + key + '" c="' + code + '" kc=' + kc);
    if (ctrl.keyLog.length > 8) {
      ctrl.keyLog.length = 8;
    }
    return ctrl.lastKey;
  }

  function pushSecretChar(ctrl, ch) {
    if (!ch || ch.length !== 1) { return false; }
    ctrl.buffer += ch;
    if (ctrl.buffer.length > ctrl.secretSequence.length) {
      ctrl.buffer = ctrl.buffer.slice(-ctrl.secretSequence.length);
    }
    if (ctrl.buffer === ctrl.secretSequence) {
      ctrl.buffer = '';
      return true;
    }
    return false;
  }

  function applyMultiTap(ctrl, text, digitKey) {
    var chars = MULTI_TAP_MAP[digitKey];
    if (!chars) { return text; }

    var now = Date.now();
    var mt = ctrl.multiTap;
    var isSameCycle = (mt.lastKey === digitKey) && ((now - mt.lastTime) < mt.timeoutMs) && text.length > 0;

    if (isSameCycle) {
      mt.cycleIdx = (mt.cycleIdx + 1) % chars.length;
      text = text.slice(0, -1);
    } else {
      mt.lastKey = digitKey;
      mt.cycleIdx = 0;
    }
    mt.lastTime = now;

    var ch = chars.charAt(mt.cycleIdx);
    if (mt.upperCase && ch >= 'a' && ch <= 'z') {
      ch = ch.toUpperCase();
    }
    return text + ch;
  }

  function toggleCase(ctrl) {
    ctrl.multiTap.upperCase = !ctrl.multiTap.upperCase;
    ctrl.multiTap.lastKey = '';
    return ctrl.multiTap.upperCase;
  }

  function resetMultiTap(ctrl) {
    ctrl.multiTap.lastKey = '';
    ctrl.multiTap.cycleIdx = 0;
  }

  var api = {
    createKeypadController: createKeypadController,
    recordKeyEvent: recordKeyEvent,
    pushSecretChar: pushSecretChar,
    applyMultiTap: applyMultiTap,
    toggleCase: toggleCase,
    resetMultiTap: resetMultiTap
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OliveCalcKeypad = api;
  }
})(typeof window !== 'undefined' ? window : this);
