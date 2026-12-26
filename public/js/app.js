/**
 * OliveCalc Main Application Controller (ES5-compatible)
 * Manages Calculator, Hidden AI Menu, Optional PIN Gate, AI Chat, Camera, and Keypad Diagnostics.
 */
(function () {
  var calc = window.OliveCalcEngine.createCalculator();
  var keypad = window.OliveCalcKeypad.createKeypadController('2580');

  var MENU_ITEMS = [
    { id: 'openai', label: '1. ChatGPT' },
    { id: 'gemini', label: '2. Gemini' },
    { id: 'anthropic', label: '3. Claude' },
    { id: 'back', label: '4. Back to Calc' }
  ];

  var state = {
    screen: 'calc',        // 'calc' | 'pin' | 'menu' | 'ai' | 'camera'
    menuIdx: 0,
    provider: 'gemini',
    aiModeLabel: 'MOCK',
    aiPages: ['Type prompt via keys 0-9 or keyboard. Press OK/Send.'],
    aiPageIdx: 0,
    aiInput: '',
    aiHistory: [],
    aiBusy: false,
    aiError: '',
    pendingImage: null,
    camStatus: 'Idle. Press Capture to test rear camera.',
    pinEnabled: false,     // Optional client-side gate (real security is backend APP_ACCESS_PIN secret)
    pinExpected: '1234',
    pinInput: '',
    diagOpen: false
  };

  function byId(id) { return document.getElementById(id); }

  function hasClass(el, cls) {
    return el && (' ' + el.className + ' ').indexOf(' ' + cls + ' ') !== -1;
  }

  function setClass(el, cls, add) {
    if (!el) { return; }
    var exists = hasClass(el, cls);
    if (add && !exists) {
      el.className = el.className ? (el.className + ' ' + cls) : cls;
    } else if (!add && exists) {
      var re = new RegExp('(^|\\s)' + cls + '(\\s|$)', 'g');
      el.className = el.className.replace(re, ' ').replace(/^\s+|\s+$/g, '');
    }
  }

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function providerShort(p) {
    if (p === 'openai') { return 'GPT'; }
    if (p === 'gemini') { return 'GEM'; }
    return 'CLD';
  }

  function showScreen(name) {
    state.screen = name;
    var map = {
      calc: 'scr-calc',
      pin: 'scr-pin',
      menu: 'scr-menu',
      ai: 'scr-ai',
      camera: 'scr-camera'
    };
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      setClass(byId(map[keys[i]]), 'screen-active', keys[i] === name);
    }
    render();
  }

  function render() {
    // Calculator screen
    byId('calc-expr').innerHTML = escHtml(window.OliveCalcEngine.formatForDisplay(calc.expression));
    var elMain = byId('calc-main');
    elMain.innerHTML = escHtml(calc.display);
    setClass(elMain, 'calc-error', calc.error);
    byId('calc-sts-left').innerHTML = calc.error ? 'ERR' : (state.diagOpen ? 'DIAG' : 'READY');

    // PIN screen
    var dots = '';
    for (var p = 0; p < state.pinInput.length; p++) { dots += '*'; }
    for (var q = state.pinInput.length; q < 4; q++) { dots += '_'; }
    byId('pin-dots').innerHTML = dots;

    // Hidden AI Menu screen
    var menuHtml = '';
    for (var i = 0; i < MENU_ITEMS.length; i++) {
      var cls = 'menu-item' + (i === state.menuIdx ? ' menu-item-selected' : '');
      var suffix = '';
      if (MENU_ITEMS[i].id !== 'back') {
        suffix = ' [' + state.aiModeLabel + ']';
      }
      menuHtml += '<div class="' + cls + '">' + escHtml(MENU_ITEMS[i].label + suffix) + '</div>';
    }
    byId('menu-list').innerHTML = menuHtml;

    // AI Chat screen
    byId('ai-hdr-left').innerHTML = providerShort(state.provider) + ' ' + state.aiModeLabel;
    byId('ai-hdr-right').innerHTML = (state.aiPageIdx + 1) + '/' + state.aiPages.length;
    if (state.aiBusy) {
      byId('ai-body').innerHTML = 'Sending request... please wait.';
    } else if (state.aiError) {
      byId('ai-body').innerHTML = 'ERR: ' + escHtml(state.aiError);
    } else {
      byId('ai-body').innerHTML = escHtml(state.aiPages[state.aiPageIdx] || '').replace(/\n/g, '<br>');
    }
    var caseTag = keypad.multiTap.upperCase ? 'ABC' : 'abc';
    var imgTag = state.pendingImage ? ' [IMG]' : '';
    byId('ai-input-text').innerHTML = '&gt; ' + escHtml(state.aiInput) + '_' + imgTag;
    byId('ai-input-hints').innerHTML = '[' + caseTag + '] *=Case #=Del Enter=Send C=Cam M=Menu';

    // Camera screen
    byId('cam-status-text').innerHTML = escHtml(state.camStatus);
    var preview = byId('cam-preview');
    if (state.pendingImage && state.pendingImage.dataUrl) {
      preview.src = state.pendingImage.dataUrl;
      preview.style.display = 'block';
    } else {
      preview.style.display = 'none';
    }

    // Diagnostic box in bottom hidden zone
    setClass(byId('diag-box'), 'diag-open', state.diagOpen);
    byId('btn-diag').innerHTML = state.diagOpen ? 'Diag:ON' : 'Diag:OFF';
    if (state.diagOpen) {
      byId('diag-box').innerHTML = keypad.keyLog.length
        ? escHtml(keypad.keyLog.join('\n')).replace(/\n/g, '<br>')
        : 'Press any key to log key/code/keyCode...';
    }
  }

  function openHiddenMenu() {
    if (state.pinEnabled) {
      state.pinInput = '';
      showScreen('pin');
    } else {
      showScreen('menu');
    }
  }

  function submitAi() {
    if (state.aiBusy) { return; }
    var text = state.aiInput.trim();
    if (!text && !state.pendingImage) {
      state.aiError = 'Type message or add photo.';
      render();
      return;
    }

    state.aiBusy = true;
    state.aiError = '';
    var imgToSend = state.pendingImage;
    render();

    window.OliveCalcAI.sendMessage({
      provider: state.provider,
      message: text,
      history: state.aiHistory,
      image: imgToSend
    }, function (err, res) {
      state.aiBusy = false;
      if (err) {
        state.aiError = err;
        render();
        return;
      }
      state.aiModeLabel = (res.mode === 'live') ? 'LIVE' : 'MOCK';
      state.aiHistory.push({ role: 'user', text: text || '[Image]' });
      state.aiHistory.push({ role: 'assistant', text: res.reply });
      state.aiInput = '';
      state.pendingImage = null;
      window.OliveCalcKeypad.resetMultiTap(keypad);
      state.aiPages = window.OliveCalcAI.paginateText(res.reply);
      state.aiPageIdx = 0;
      render();
    });
  }

  function handleMenuSelect() {
    var chosen = MENU_ITEMS[state.menuIdx];
    if (!chosen || chosen.id === 'back') {
      showScreen('calc');
      return;
    }
    state.provider = chosen.id;
    state.aiError = '';
    state.aiPages = ['[' + providerShort(state.provider) + ' READY] Keys 2-9 multi-tap, 0 space, Enter send.'];
    state.aiPageIdx = 0;
    showScreen('ai');
  }

  function onKeyDown(ev) {
    ev = ev || window.event;
    if (!ev) { return; }

    window.OliveCalcKeypad.recordKeyEvent(keypad, ev);

    var key = ev.key || '';
    var code = ev.keyCode || ev.which || 0;

    // Never intercept Arrow keys globally (preserve normal Cloud Phone scrolling/focus)
    if (state.screen === 'calc') {
      if (key >= '0' && key <= '9') {
        window.OliveCalcEngine.inputDigit(calc, key);
        if (window.OliveCalcKeypad.pushSecretChar(keypad, key)) {
          openHiddenMenu();
          return;
        }
      } else if (key === '.') {
        window.OliveCalcEngine.inputDigit(calc, '.');
      } else if (key === '+' || key === '-' || key === '*' || key === '/') {
        window.OliveCalcEngine.inputOperator(calc, key);
      } else if (key === 'Enter' || key === '=') {
        window.OliveCalcEngine.calculate(calc);
      } else if (key === 'Backspace') {
        window.OliveCalcEngine.backspace(calc);
      } else if (key === 'c' || key === 'C' || key === 'Escape') {
        window.OliveCalcEngine.clearAll(calc);
      } else if (key === 'm' || key === 'M') {
        openHiddenMenu();
        return;
      } else if (key === 'd' || key === 'D') {
        state.diagOpen = !state.diagOpen;
      }
      render();
      return;
    }

    if (state.screen === 'pin') {
      if (key >= '0' && key <= '9') {
        state.pinInput += key;
        if (state.pinInput.length === 4) {
          if (state.pinInput === state.pinExpected) {
            showScreen('menu');
            return;
          }
          state.pinInput = '';
        }
      } else if (key === 'Backspace') {
        state.pinInput = state.pinInput.slice(0, -1);
      } else if (key === 'Escape') {
        showScreen('calc');
        return;
      }
      render();
      return;
    }

    if (state.screen === 'menu') {
      if (key === '1') { state.menuIdx = 0; handleMenuSelect(); return; }
      if (key === '2') { state.menuIdx = 1; handleMenuSelect(); return; }
      if (key === '3') { state.menuIdx = 2; handleMenuSelect(); return; }
      if (key === '4' || key === 'Escape') { showScreen('calc'); return; }
      if (key === 'ArrowUp' || code === 38) {
        state.menuIdx = (state.menuIdx + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
      } else if (key === 'ArrowDown' || code === 40) {
        state.menuIdx = (state.menuIdx + 1) % MENU_ITEMS.length;
      } else if (key === 'Enter' || code === 13) {
        handleMenuSelect();
        return;
      }
      render();
      return;
    }

    if (state.screen === 'ai') {
      if (key === 'Escape') { showScreen('menu'); return; }
      if (key === 'ArrowUp' || key === '[') {
        if (state.aiPageIdx > 0) { state.aiPageIdx -= 1; }
      } else if (key === 'ArrowDown' || key === ']') {
        if (state.aiPageIdx < state.aiPages.length - 1) { state.aiPageIdx += 1; }
      } else if (key === '*') {
        window.OliveCalcKeypad.toggleCase(keypad);
      } else if (key === '#' || key === 'Backspace') {
        state.aiInput = state.aiInput.slice(0, -1);
        window.OliveCalcKeypad.resetMultiTap(keypad);
      } else if (key === 'Enter' || code === 13) {
        submitAi();
        return;
      } else if (key >= '0' && key <= '9') {
        state.aiInput = window.OliveCalcKeypad.applyMultiTap(keypad, state.aiInput, key);
      } else if (key.length === 1 && !ev.ctrlKey && !ev.metaKey) {
        if (key === 'm' || key === 'M') { showScreen('menu'); return; }
        state.aiInput += key;
      }
      render();
      return;
    }

    if (state.screen === 'camera') {
      if (key === 'Escape') { showScreen('ai'); return; }
      render();
    }
  }

  function bindBtn(id, fn) {
    var el = byId(id);
    if (el) { el.addEventListener('click', fn, false); }
  }

  function bindControls() {
    // Hidden-zone buttons for keypad-free desktop / unmounted testing
    var digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'];
    for (var i = 0; i < digits.length; i++) {
      (function (d) {
        bindBtn('btn-d-' + (d === '.' ? 'dot' : d), function () {
          if (state.screen === 'calc') {
            window.OliveCalcEngine.inputDigit(calc, d);
            if (d !== '.' && window.OliveCalcKeypad.pushSecretChar(keypad, d)) {
              openHiddenMenu();
              return;
            }
          } else if (state.screen === 'ai' && d !== '.') {
            state.aiInput = window.OliveCalcKeypad.applyMultiTap(keypad, state.aiInput, d);
          }
          render();
        });
      })(digits[i]);
    }

    bindBtn('btn-op-add', function () { window.OliveCalcEngine.inputOperator(calc, '+'); render(); });
    bindBtn('btn-op-sub', function () { window.OliveCalcEngine.inputOperator(calc, '-'); render(); });
    bindBtn('btn-op-mul', function () { window.OliveCalcEngine.inputOperator(calc, '*'); render(); });
    bindBtn('btn-op-div', function () { window.OliveCalcEngine.inputOperator(calc, '/'); render(); });
    bindBtn('btn-eq', function () {
      if (state.screen === 'calc') { window.OliveCalcEngine.calculate(calc); }
      else if (state.screen === 'menu') { handleMenuSelect(); return; }
      else if (state.screen === 'ai') { submitAi(); return; }
      render();
    });
    bindBtn('btn-bs', function () {
      if (state.screen === 'calc') { window.OliveCalcEngine.backspace(calc); }
      else if (state.screen === 'ai') { state.aiInput = state.aiInput.slice(0, -1); }
      render();
    });
    bindBtn('btn-ac', function () {
      if (state.screen === 'calc') { window.OliveCalcEngine.clearAll(calc); }
      else { showScreen('calc'); return; }
      render();
    });

    bindBtn('btn-menu', function () { openHiddenMenu(); });
    bindBtn('btn-diag', function () { state.diagOpen = !state.diagOpen; render(); });
    bindBtn('btn-cam', function () {
      state.camStatus = 'Checking camera...';
      showScreen('camera');
      window.OliveCalcCamera.probeStream(function (err) {
        if (err) {
          state.camStatus = err;
        } else {
          state.camStatus = 'Rear camera ready. Tap Snap to capture.';
        }
        render();
      });
    });

    bindBtn('btn-cam-snap', function () {
      var input = byId('cam-file-input');
      if (input) { input.click(); }
    });
    bindBtn('btn-cam-send', function () {
      if (!state.pendingImage) {
        state.camStatus = 'Capture an image first.';
        render();
        return;
      }
      showScreen('ai');
      submitAi();
    });
    bindBtn('btn-cam-back', function () { showScreen('ai'); });

    var fileInput = byId('cam-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        window.OliveCalcCamera.readFileInput(fileInput, function (err, imgObj) {
          if (err) {
            state.camStatus = err;
          } else {
            state.pendingImage = imgObj;
            state.camStatus = 'Ready: ' + imgObj.width + 'x' + imgObj.height + ' (' + imgObj.sizeKB + ' KB)';
          }
          render();
        });
      }, false);
    }

    document.addEventListener('keydown', onKeyDown, false);
  }

  bindControls();
  render();
})();
