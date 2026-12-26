/**
 * OliveCalc Main Application Controller (ES5-compatible)
 * Screen-only 240 x 84 px interface inspired by the built-in itel Calculator:
 *   D-pad Up=+   Down=-   Left=*   Right=/   OK/Enter==
 *   SoftLeft/C=Clear   SoftRight/BS/#=Back   *=decimal(.)
 *   Type 2985 and press Enter or = to open Hidden AI Menu (also M on desktop).
 */
(function () {
  var calc = window.OliveCalcEngine.createCalculator();
  var keypad = window.OliveCalcKeypad.createKeypadController('2985');

  var MENU_ITEMS = [
    { id: 'openai', label: '1. ChatGPT' },
    { id: 'gemini', label: '2. Gemini' },
    { id: 'anthropic', label: '3. Claude' },
    { id: 'back', label: '4. Back to Calc' }
  ];

  var state = {
    screen: 'calc',        // 'calc' | 'pin' | 'menu' | 'ai' | 'camera' | 'diag'
    menuIdx: 0,
    provider: 'gemini',
    aiModeLabel: 'MOCK',
    aiPages: ['Keys 2-9 multi-tap, 0 space, Enter send, SoftLeft cam.'],
    aiPageIdx: 0,
    aiInput: '',
    aiHistory: [],
    aiBusy: false,
    aiError: '',
    pendingImage: null,
    camStatus: 'Press Snap to capture question.',
    pinEnabled: false,
    pinExpected: '1234',
    pinInput: '',
    flashTimer: null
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

  function flashDpad(btnId) {
    var el = byId(btnId);
    if (!el) { return; }
    var ids = ['dpad-add', 'dpad-sub', 'dpad-mul', 'dpad-div', 'dpad-eq'];
    for (var i = 0; i < ids.length; i++) {
      setClass(byId(ids[i]), 'dpad-btn-flash', false);
    }
    setClass(el, 'dpad-btn-flash', true);
    if (state.flashTimer) { clearTimeout(state.flashTimer); }
    state.flashTimer = setTimeout(function () {
      setClass(el, 'dpad-btn-flash', false);
    }, 180);
  }

  function showScreen(name) {
    state.screen = name;
    var map = {
      calc: 'scr-calc',
      pin: 'scr-pin',
      menu: 'scr-menu',
      ai: 'scr-ai',
      camera: 'scr-camera',
      diag: 'scr-diag'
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

    // PIN screen
    var dots = '';
    for (var p = 0; p < state.pinInput.length; p++) { dots += '*'; }
    for (var q = state.pinInput.length; q < 4; q++) { dots += '_'; }
    byId('pin-dots').innerHTML = dots;

    // Hidden AI Menu screen (high-contrast selected item)
    var menuHtml = '';
    for (var i = 0; i < MENU_ITEMS.length; i++) {
      var cls = 'menu-item' + (i === state.menuIdx ? ' menu-item-selected' : '');
      var suffix = (MENU_ITEMS[i].id !== 'back') ? (' [' + state.aiModeLabel + ']') : '';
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
    byId('ai-input-hints').innerHTML = '[' + caseTag + '] *=Case #=Del OK=Send C=Cam';

    // Camera screen
    byId('cam-status-text').innerHTML = escHtml(state.camStatus);
    var preview = byId('cam-preview');
    if (state.pendingImage && state.pendingImage.dataUrl) {
      preview.src = state.pendingImage.dataUrl;
      preview.style.display = 'block';
      byId('sk-cam-snap').innerHTML = 'Send';
    } else {
      preview.style.display = 'none';
      byId('sk-cam-snap').innerHTML = 'Snap';
    }

    // In-screen Diagnostic screen
    if (keypad.lastKey) {
      byId('diag-last').innerHTML = 'k=' + escHtml(keypad.lastKey.key) +
        ' c=' + escHtml(keypad.lastKey.code) + ' kc=' + keypad.lastKey.keyCode;
    } else {
      byId('diag-last').innerHTML = 'key: -- | code: -- | kc: --';
    }
    byId('diag-hist').innerHTML = keypad.keyLog.length
      ? escHtml(keypad.keyLog.slice(0, 3).join('\n')).replace(/\n/g, '<br>')
      : 'Press any physical key to inspect.';
  }

  function isOkOrEqualsKey(key, code) {
    return key === 'Enter' || key === '=' || key === 'Select' ||
      key === 'Accept' || key === 'OK' || key === 'Ok' ||
      key === 'Center' || key === 'SoftCenter' ||
      code === 13 || code === 23 || code === 66 || code === 187;
  }

  function handleCalcEquals() {
    var expr = String(calc.expression || '').replace(/\s+/g, '');
    if (expr === keypad.secretSequence) {
      window.OliveCalcEngine.clearAll(calc);
      openHiddenMenu();
      return;
    }
    window.OliveCalcEngine.calculate(calc);
    flashDpad('dpad-eq');
    render();
  }

  function openHiddenMenu() {
    if (state.pinEnabled) {
      state.pinInput = '';
      showScreen('pin');
    } else {
      showScreen('menu');
    }
  }

  function openCamera() {
    state.camStatus = 'Checking camera...';
    showScreen('camera');
    window.OliveCalcCamera.probeStream(function (err) {
      state.camStatus = err ? err : 'Camera ready. Press Snap/OK.';
      render();
    });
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
    state.aiPages = ['[' + providerShort(state.provider) + ' READY] Keys 2-9 multi-tap, 0 space, OK send.'];
    state.aiPageIdx = 0;
    showScreen('ai');
  }

  function preventIfSafe(ev) {
    if (ev && ev.preventDefault) { ev.preventDefault(); }
  }

  function onKeyDown(ev) {
    ev = ev || window.event;
    if (!ev) { return; }

    window.OliveCalcKeypad.recordKeyEvent(keypad, ev);

    var key = ev.key || '';
    var code = ev.keyCode || ev.which || 0;

    // 1. CALCULATOR (itel built-in D-pad cross layout)
    if (state.screen === 'calc') {
      if (key >= '0' && key <= '9') {
        window.OliveCalcEngine.inputDigit(calc, key);
      } else if (key === '.' || key === '*') {
        window.OliveCalcEngine.inputDigit(calc, '.');
      } else if (key === 'ArrowUp' || code === 38) {
        preventIfSafe(ev);
        window.OliveCalcEngine.inputOperator(calc, '+');
        flashDpad('dpad-add');
      } else if (key === 'ArrowDown' || code === 40) {
        preventIfSafe(ev);
        window.OliveCalcEngine.inputOperator(calc, '-');
        flashDpad('dpad-sub');
      } else if (key === 'ArrowLeft' || code === 37) {
        preventIfSafe(ev);
        window.OliveCalcEngine.inputOperator(calc, '*');
        flashDpad('dpad-mul');
      } else if (key === 'ArrowRight' || code === 39) {
        preventIfSafe(ev);
        window.OliveCalcEngine.inputOperator(calc, '/');
        flashDpad('dpad-div');
      } else if (key === '+' || key === '-' || key === '/') {
        window.OliveCalcEngine.inputOperator(calc, key);
      } else if (isOkOrEqualsKey(key, code)) {
        preventIfSafe(ev);
        handleCalcEquals();
        return;
      } else if (key === 'Backspace' || key === '#' || key === 'SoftRight' || code === 8) {
        window.OliveCalcEngine.backspace(calc);
      } else if (key === 'SoftLeft' || key === 'c' || key === 'C' || key === 'Escape' || code === 27) {
        window.OliveCalcEngine.clearAll(calc);
      } else if (key === 'm' || key === 'M') {
        openHiddenMenu();
        return;
      } else if (key === 'd' || key === 'D') {
        showScreen('diag');
        return;
      }
      render();
      return;
    }

    // 2. PIN GATE
    if (state.screen === 'pin') {
      if (key >= '0' && key <= '9') {
        state.pinInput += key;
        if (state.pinInput.length === 4) {
          if (state.pinInput === state.pinExpected) { showScreen('menu'); return; }
          state.pinInput = '';
        }
      } else if (key === 'Backspace' || key === '#' || key === 'SoftRight') {
        state.pinInput = state.pinInput.slice(0, -1);
      } else if (key === 'SoftLeft' || key === 'Escape') {
        showScreen('calc');
        return;
      }
      render();
      return;
    }

    // 3. HIDDEN AI MENU
    if (state.screen === 'menu') {
      if (key === '1') { state.menuIdx = 0; handleMenuSelect(); return; }
      if (key === '2') { state.menuIdx = 1; handleMenuSelect(); return; }
      if (key === '3') { state.menuIdx = 2; handleMenuSelect(); return; }
      if (key === '4' || key === 'Escape' || key === 'SoftRight') { showScreen('calc'); return; }
      if (key === 'SoftLeft' || key === 'd' || key === 'D') { showScreen('diag'); return; }
      if (key === 'ArrowUp' || code === 38) {
        preventIfSafe(ev);
        state.menuIdx = (state.menuIdx + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
      } else if (key === 'ArrowDown' || code === 40) {
        preventIfSafe(ev);
        state.menuIdx = (state.menuIdx + 1) % MENU_ITEMS.length;
      } else if (isOkOrEqualsKey(key, code)) {
        handleMenuSelect();
        return;
      }
      render();
      return;
    }

    // 4. AI CHAT
    if (state.screen === 'ai') {
      if (key === 'Escape' || key === 'SoftRight') { showScreen('menu'); return; }
      if (key === 'SoftLeft') { openCamera(); return; }
      if (key === 'ArrowUp' || key === '[' || code === 38) {
        preventIfSafe(ev);
        if (state.aiPageIdx > 0) { state.aiPageIdx -= 1; }
      } else if (key === 'ArrowDown' || key === ']' || code === 40) {
        preventIfSafe(ev);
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
        if (key === 'c' || key === 'C') { openCamera(); return; }
        if (key === 'm' || key === 'M') { showScreen('menu'); return; }
        state.aiInput += key;
      }
      render();
      return;
    }

    // 5. CAMERA
    if (state.screen === 'camera') {
      if (key === 'Escape' || key === 'SoftRight') { showScreen('ai'); return; }
      if (key === 'Enter' || key === 'SoftLeft' || code === 13) {
        if (state.pendingImage) {
          showScreen('ai');
          submitAi();
        } else {
          var fi = byId('cam-file-input');
          if (fi) { fi.click(); }
        }
        return;
      }
      render();
      return;
    }

    // 6. IN-SCREEN DIAGNOSTICS
    if (state.screen === 'diag') {
      if (key === 'Escape' || key === 'SoftRight') { showScreen('menu'); return; }
      if (key === 'SoftLeft') { keypad.keyLog = []; keypad.lastKey = null; }
      render();
    }
  }

  function bindBtn(id, fn) {
    var el = byId(id);
    if (el) { el.addEventListener('click', fn, false); }
  }

  function bindControls() {
    bindBtn('dpad-add', function () { window.OliveCalcEngine.inputOperator(calc, '+'); flashDpad('dpad-add'); render(); });
    bindBtn('dpad-sub', function () { window.OliveCalcEngine.inputOperator(calc, '-'); flashDpad('dpad-sub'); render(); });
    bindBtn('dpad-mul', function () { window.OliveCalcEngine.inputOperator(calc, '*'); flashDpad('dpad-mul'); render(); });
    bindBtn('dpad-div', function () { window.OliveCalcEngine.inputOperator(calc, '/'); flashDpad('dpad-div'); render(); });
    bindBtn('dpad-eq', function () { handleCalcEquals(); });

    bindBtn('sk-clear', function () { window.OliveCalcEngine.clearAll(calc); render(); });
    bindBtn('sk-back', function () { window.OliveCalcEngine.backspace(calc); render(); });

    bindBtn('sk-pin-cancel', function () { showScreen('calc'); });
    bindBtn('sk-pin-del', function () { state.pinInput = state.pinInput.slice(0, -1); render(); });

    bindBtn('sk-menu-diag', function () { showScreen('diag'); });
    bindBtn('sk-menu-back', function () { showScreen('calc'); });
    bindBtn('sk-ai-cam', function () { openCamera(); });
    bindBtn('sk-ai-back', function () { showScreen('menu'); });

    bindBtn('sk-cam-snap', function () {
      if (state.pendingImage) {
        showScreen('ai');
        submitAi();
      } else {
        var input = byId('cam-file-input');
        if (input) { input.click(); }
      }
    });
    bindBtn('sk-cam-back', function () { showScreen('ai'); });

    bindBtn('sk-diag-clear', function () { keypad.keyLog = []; keypad.lastKey = null; render(); });
    bindBtn('sk-diag-back', function () { showScreen('menu'); });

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

  function checkServerMode() {
    if (typeof fetch !== 'function' || window.location.protocol === 'file:') { return; }
    fetch('/api/health')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.mode === 'live') {
          state.aiModeLabel = 'LIVE';
          render();
        }
      })
      .catch(function () {});
  }

  bindControls();
  render();
  checkServerMode();
})();
