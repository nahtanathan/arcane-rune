/**
 * BonusPopup — vanilla display module (no frameworks).
 * API: show / hide / update / configure / connectEvents / disconnectEvents
 *
 * Load after BonusPopup.css. Example:
 *   <link rel="stylesheet" href="/ui/BonusPopup.css" />
 *   <script src="/ui/BonusPopup.js"></script>
 *
 * Event bus (default document):
 *   EVENT_BONUS_START  detail: { totalSpins, multiplier, currentSpin }
 *   EVENT_SPIN_UPDATE  detail: { currentSpin }  (and optional other fields)
 *   EVENT_BONUS_END    → hide()
 */

(function bonusPopupModule(global) {
  'use strict';

  const DEFAULT_EVENT_TARGET = typeof document !== 'undefined' ? document : null;

  let rootEl = null;
  let eventTarget = DEFAULT_EVENT_TARGET;
  let onStartBonus = function () {};
  let connected = false;
  let boundHandlers = null;

  let state = {
    totalSpins: 0,
    multiplier: 0,
    currentSpin: 0,
  };

  /** @type {{ raf: number | null, from: number, to: number, prop: string, el: HTMLElement } | null} */
  let countAnim = null;

  function qs(sel) {
    return rootEl && rootEl.querySelector(sel);
  }

  function ensureDom() {
    if (rootEl) return;

    rootEl = document.createElement('div');
    rootEl.className = 'bonus-popup-root';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.innerHTML = [
      '<div class="bonus-popup-backdrop" aria-hidden="true"></div>',
      '<div class="bonus-popup-panel-wrap">',
      '  <div class="bonus-popup-panel">',
      '    <span class="bonus-popup-gem bonus-popup-gem--tl" aria-hidden="true"></span>',
      '    <span class="bonus-popup-gem bonus-popup-gem--tr" aria-hidden="true"></span>',
      '    <span class="bonus-popup-gem bonus-popup-gem--bl" aria-hidden="true"></span>',
      '    <span class="bonus-popup-gem bonus-popup-gem--br" aria-hidden="true"></span>',
      '    <h2 class="bonus-popup-title">Bonus triggered</h2>',
      '    <hr class="bonus-popup-rule" />',
      '    <div class="bonus-popup-rows">',
      '      <div class="bonus-popup-row">',
      '        <span class="bonus-popup-label">Spins</span>',
      '        <span class="bonus-popup-value" data-bp-field="totalSpins">0</span>',
      '      </div>',
      '      <div class="bonus-popup-row">',
      '        <span class="bonus-popup-label">Multiplier</span>',
      '        <span class="bonus-popup-value bonus-popup-value--accent" data-bp-field="multiplier">x0</span>',
      '      </div>',
      '      <div class="bonus-popup-row">',
      '        <span class="bonus-popup-label">Current spin</span>',
      '        <span class="bonus-popup-value" data-bp-field="currentSpin">0 / 0</span>',
      '      </div>',
      '    </div>',
      '    <hr class="bonus-popup-rule" />',
      '    <div class="bonus-popup-actions">',
      '      <button type="button" class="bonus-popup-btn" data-bp-start>Continue</button>',
      '    </div>',
      '  </div>',
      '</div>',
    ].join('');

    document.body.appendChild(rootEl);

    qs('[data-bp-start]').addEventListener('click', function () {
      onStartBonus();
    });
  }

  function cancelCountAnim() {
    if (countAnim != null && countAnim.raf != null) {
      cancelAnimationFrame(countAnim.raf);
    }
    countAnim = null;
  }

  function renderStatic() {
    var totalEl = qs('[data-bp-field="totalSpins"]');
    var multEl = qs('[data-bp-field="multiplier"]');
    var curEl = qs('[data-bp-field="currentSpin"]');
    if (totalEl) totalEl.textContent = String(state.totalSpins);
    if (multEl) multEl.textContent = 'x' + String(state.multiplier);
    if (curEl) curEl.textContent = String(state.currentSpin) + ' / ' + String(state.totalSpins);
  }

  function animateNumberTo(targetCurrent, durationMs) {
    cancelCountAnim();
    var curEl = qs('[data-bp-field="currentSpin"]');
    if (!curEl) return;

    var from = state.currentSpin;
    var to = targetCurrent;
    if (from === to) {
      renderStatic();
      return;
    }

    var t0 = performance.now();
    function tick(now) {
      var u = Math.min(1, (now - t0) / durationMs);
      // easeOutCubic
      var e = 1 - Math.pow(1 - u, 3);
      var v = Math.round(from + (to - from) * e);
      state.currentSpin = v;
      curEl.textContent = String(v) + ' / ' + String(state.totalSpins);
      if (u < 1) {
        var id = requestAnimationFrame(tick);
        countAnim = { raf: id, from: from, to: to, prop: 'currentSpin', el: curEl };
      } else {
        state.currentSpin = to;
        curEl.textContent = String(to) + ' / ' + String(state.totalSpins);
        countAnim = null;
      }
    }
    countAnim = { raf: requestAnimationFrame(tick), from: from, to: to, prop: 'currentSpin', el: curEl };
  }

  function mergeState(patch) {
    if (patch && typeof patch.totalSpins === 'number') state.totalSpins = patch.totalSpins;
    if (patch && typeof patch.multiplier === 'number') state.multiplier = patch.multiplier;
    if (patch && typeof patch.currentSpin === 'number') state.currentSpin = patch.currentSpin;
  }

  function show(patch) {
    ensureDom();
    cancelCountAnim();
    state = { totalSpins: 0, multiplier: 0, currentSpin: 0 };
    mergeState(patch || {});
    renderStatic();

    rootEl.classList.remove('bp-bounce');
    rootEl.classList.add('bp-visible');
    rootEl.setAttribute('aria-hidden', 'false');

    // restart bounce next frame
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        rootEl.classList.add('bp-bounce');
      });
    });
  }

  function hide() {
    cancelCountAnim();
    if (!rootEl) return;
    rootEl.classList.remove('bp-visible', 'bp-bounce');
    rootEl.setAttribute('aria-hidden', 'true');
  }

  function isVisible() {
    return !!(rootEl && rootEl.classList.contains('bp-visible'));
  }

  /**
   * @param {object} patch
   * @param {{ animate?: boolean, durationMs?: number }} [opts] animate: count-up current spin (default true). durationMs for count-up duration.
   */
  function update(patch, opts) {
    ensureDom();
    var animate = !opts || opts.animate !== false;

    if (patch && typeof patch.totalSpins === 'number') state.totalSpins = patch.totalSpins;
    if (patch && typeof patch.multiplier === 'number') state.multiplier = patch.multiplier;

    var totalEl = qs('[data-bp-field="totalSpins"]');
    var multEl = qs('[data-bp-field="multiplier"]');
    if (totalEl) totalEl.textContent = String(state.totalSpins);
    if (multEl) multEl.textContent = 'x' + String(state.multiplier);

    if (animate && patch && typeof patch.currentSpin === 'number' && patch.currentSpin !== state.currentSpin) {
      animateNumberTo(patch.currentSpin, typeof opts === 'object' && opts && opts.durationMs ? opts.durationMs : 380);
    } else {
      if (patch && typeof patch.currentSpin === 'number') state.currentSpin = patch.currentSpin;
      var curEl = qs('[data-bp-field="currentSpin"]');
      if (curEl) curEl.textContent = String(state.currentSpin) + ' / ' + String(state.totalSpins);
    }
  }

  function configure(cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    if (typeof cfg.onStartBonus === 'function') onStartBonus = cfg.onStartBonus;
    if (Object.prototype.hasOwnProperty.call(cfg, 'eventTarget')) {
      eventTarget = cfg.eventTarget || DEFAULT_EVENT_TARGET;
    }
  }

  function onBonusStart(ev) {
    var d = (ev && ev.detail) || {};
    show({
      totalSpins: Number(d.totalSpins) || 0,
      multiplier: Number(d.multiplier) || 0,
      currentSpin: Number(d.currentSpin) || 0,
    });
  }

  function onSpinUpdate(ev) {
    var d = (ev && ev.detail) || {};
    var patch = {};
    if (typeof d.totalSpins === 'number') patch.totalSpins = d.totalSpins;
    if (typeof d.multiplier === 'number') patch.multiplier = d.multiplier;
    if (typeof d.currentSpin === 'number') patch.currentSpin = d.currentSpin;
    if (Object.keys(patch).length === 0) return;
    update(patch, { animate: d.animate !== false });
  }

  function onBonusEnd() {
    hide();
  }

  function connectEvents() {
    if (connected || !eventTarget) return;
    boundHandlers = {
      start: onBonusStart,
      spin: onSpinUpdate,
      end: onBonusEnd,
    };
    eventTarget.addEventListener('EVENT_BONUS_START', boundHandlers.start);
    eventTarget.addEventListener('EVENT_SPIN_UPDATE', boundHandlers.spin);
    eventTarget.addEventListener('EVENT_BONUS_END', boundHandlers.end);
    connected = true;
  }

  function disconnectEvents() {
    if (!connected || !eventTarget || !boundHandlers) return;
    eventTarget.removeEventListener('EVENT_BONUS_START', boundHandlers.start);
    eventTarget.removeEventListener('EVENT_SPIN_UPDATE', boundHandlers.spin);
    eventTarget.removeEventListener('EVENT_BONUS_END', boundHandlers.end);
    boundHandlers = null;
    connected = false;
  }

  function setStartEnabled(enabled) {
    ensureDom();
    var btn = qs('[data-bp-start]');
    if (btn) btn.disabled = !enabled;
  }

  var api = {
    show: show,
    hide: hide,
    isVisible: isVisible,
    update: update,
    configure: configure,
    connectEvents: connectEvents,
    disconnectEvents: disconnectEvents,
    /** @param {boolean} enabled */
    setStartEnabled: setStartEnabled,
    /** read-only snapshot */
    getState: function () {
      return { totalSpins: state.totalSpins, multiplier: state.multiplier, currentSpin: state.currentSpin };
    },
  };

  global.BonusPopup = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
