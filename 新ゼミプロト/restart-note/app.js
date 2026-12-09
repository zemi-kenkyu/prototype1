/**
 * 就活リスタートAI 共通アプリケーション基盤
 * window.USER_PERSONAS および window.APP_PERSONA_KEY を参照して動作します。
 */
(function () {
  'use strict';

  const ICONS = {
    sparklesSm:
      '<svg class="w-3.5 h-3.5 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
  };

  const PHASE_CONFIG = {
    emotionDumpTarget: 5, // 感情受容から状況整理へ強制移行する吐き出し回数
    analysisTarget: 6,    // 状況整理(どこで落ちたか確認1回 + 振り返り1回 + 自己理解4回)の回数
  };

  const PHASE_PALETTES = {
    1: {
      appBg: '#FAF6F0',
      headerBg: '#FFFBF7',
      footerBg: '#FFFBF7',
      border: '#FED7AA',
      accent: '#F97316',
      accentDark: '#EA580C',
      accentText: '#C2410C',
      gradFrom: '#F59E0B',
      gradTo: '#F97316',
      aiBorder: '#FFEDD5',
      inputBg: '#FEF3E8',
      ambientTop: '#F59E0B',
      ambientBottom: '#F97316',
      placeholder: 'ここをタップして気持ちを話す（自由に入力もできます）',
    },
    2: {
      appBg: '#EFF5FC',
      headerBg: '#F8FBFF',
      footerBg: '#F8FBFF',
      border: '#BFDBFE',
      accent: '#2563EB',
      accentDark: '#1D4ED8',
      accentText: '#1E40AF',
      gradFrom: '#3B82F6',
      gradTo: '#4F46E5',
      aiBorder: '#DBEAFE',
      inputBg: '#EBF2FC',
      ambientTop: '#3B82F6',
      ambientBottom: '#6366F1',
      placeholder: 'ここをタップして状況を話す、または自由に入力してね',
    },
    3: {
      appBg: '#ECF9F3',
      headerBg: '#F5FCF9',
      footerBg: '#F5FCF9',
      border: '#A7F3D0',
      accent: '#059669',
      accentDark: '#047857',
      accentText: '#065F46',
      gradFrom: '#10B981',
      gradTo: '#0D9488',
      aiBorder: '#D1FAE5',
      inputBg: '#E6F6EF',
      ambientTop: '#10B981',
      ambientBottom: '#14B8A6',
      placeholder: 'おすすめ企業や次の一歩について質問してみてね',
    },
  };

  function getActivePersona() {
    const personas = window.USER_PERSONAS || {};
    const key = window.APP_PERSONA_KEY || 'user1';
    return personas[key] || personas.user1;
  }

  const STATE = {
    phase: 1,
    emotionDumpCount: 0,
    analysisStepCount: 0,
    actionStepCount: 0,
    history: [],
    isWaitingAi: false,
    isRestMode: false,
    isCompleted: false,
    colorPosition: 1.0,
    targetColorPosition: 1.0,
    colorAnimFrame: null,
  };

  /* ───────────────────────────────────────────────────────────────────────
   * COLOR INTERPOLATION ENGINE
   * ─────────────────────────────────────────────────────────────────────── */
  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function lerpHex(hexA, hexB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a.r + (b.r - a.r) * clamped);
    const g = Math.round(a.g + (b.g - a.g) * clamped);
    const bl = Math.round(a.b + (b.b - a.b) * clamped);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function hexToRgba(hexA, hexB, t, alpha) {
    const clamped = Math.max(0, Math.min(1, t));
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a.r + (b.r - a.r) * clamped);
    const g = Math.round(a.g + (b.g - a.g) * clamped);
    const bl = Math.round(a.b + (b.b - a.b) * clamped);
    return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
  }

  function applyThemeAtPosition(pos) {
    let fromPhase = 1;
    let toPhase = 2;
    let t = 0;

    if (pos <= 1) {
      fromPhase = 1; toPhase = 2; t = 0;
    } else if (pos < 2) {
      fromPhase = 1; toPhase = 2; t = pos - 1;
    } else if (pos === 2) {
      fromPhase = 2; toPhase = 3; t = 0;
    } else if (pos < 3) {
      fromPhase = 2; toPhase = 3; t = pos - 2;
    } else {
      fromPhase = 3; toPhase = 3; t = 0;
    }

    const pA = PHASE_PALETTES[fromPhase];
    const pB = PHASE_PALETTES[toPhase];
    const rootStyle = document.documentElement.style;

    rootStyle.setProperty('--theme-app-bg', lerpHex(pA.appBg, pB.appBg, t));
    rootStyle.setProperty('--theme-header-bg', hexToRgba(pA.headerBg, pB.headerBg, t, 0.92));
    rootStyle.setProperty('--theme-footer-bg', hexToRgba(pA.footerBg, pB.footerBg, t, 0.95));
    rootStyle.setProperty('--theme-border', lerpHex(pA.border, pB.border, t));
    rootStyle.setProperty('--theme-accent', lerpHex(pA.accent, pB.accent, t));
    rootStyle.setProperty('--theme-accent-dark', lerpHex(pA.accentDark, pB.accentDark, t));
    rootStyle.setProperty('--theme-accent-text', lerpHex(pA.accentText, pB.accentText, t));
    rootStyle.setProperty('--theme-accent-shadow', hexToRgba(pA.accent, pB.accent, t, 0.28));
    rootStyle.setProperty('--theme-grad-from', lerpHex(pA.gradFrom, pB.gradFrom, t));
    rootStyle.setProperty('--theme-grad-to', lerpHex(pA.gradTo, pB.gradTo, t));
    rootStyle.setProperty('--theme-ai-border', lerpHex(pA.aiBorder, pB.aiBorder, t));
    rootStyle.setProperty('--theme-input-bg', lerpHex(pA.inputBg, pB.inputBg, t));
    rootStyle.setProperty('--theme-ambient-top', hexToRgba(pA.ambientTop, pB.ambientTop, t, 0.18));
    rootStyle.setProperty('--theme-ambient-bottom', hexToRgba(pA.ambientBottom, pB.ambientBottom, t, 0.16));
  }

  function animateThemeTo(targetPos, duration = 900) {
    if (STATE.colorAnimFrame) {
      cancelAnimationFrame(STATE.colorAnimFrame);
      STATE.colorAnimFrame = null;
    }

    const startPos = STATE.colorPosition;
    STATE.targetColorPosition = targetPos;

    if (Math.abs(targetPos - startPos) < 0.001 || duration <= 0) {
      STATE.colorPosition = targetPos;
      applyThemeAtPosition(targetPos);
      return;
    }

    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / duration);
      const eased = rawT < 0.5
        ? 4 * rawT * rawT * rawT
        : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      STATE.colorPosition = startPos + (targetPos - startPos) * eased;
      applyThemeAtPosition(STATE.colorPosition);

      if (rawT < 1) {
        STATE.colorAnimFrame = requestAnimationFrame(step);
      } else {
        STATE.colorPosition = targetPos;
        applyThemeAtPosition(targetPos);
        STATE.colorAnimFrame = null;
      }
    }

    STATE.colorAnimFrame = requestAnimationFrame(step);
  }

  function updateInputPlaceholder() {
    if (STATE.isRestMode || STATE.isCompleted) return;
    const input = document.getElementById('messageInput');
    const palette = PHASE_PALETTES[STATE.phase] || PHASE_PALETTES[1];
    if (input) {
      input.placeholder = palette.placeholder;
    }
  }

  /* ───────────────────────────────────────────────────────────────────────
   * INITIALIZATION & INPUT HANDLERS
   * ─────────────────────────────────────────────────────────────────────── */
  function initApp() {
    const persona = getActivePersona();
    const subtitleEl = document.getElementById('headerSubtitle');
    if (subtitleEl && persona && persona.subtitle) {
      subtitleEl.textContent = persona.subtitle;
    }

    const btnReset = document.getElementById('btnReset');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        resetAll();
      });
    }

    const btnMic = document.getElementById('btnMic');
    if (btnMic) {
      btnMic.addEventListener('click', () => {
        simulateVoiceInput();
      });
    }

    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.addEventListener('click', () => {
        populatePresetOnInputClick();
      });

      messageInput.addEventListener('input', () => {
        autoResizeTextarea(messageInput);
      });

      messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          handleSend();
        }
      });
    }

    resetAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 112;
    el.style.height = Math.min(el.scrollHeight, maxHeight) + 'px';
  }

  function getNextPresetUserInput() {
    const persona = getActivePersona();
    if (!persona) return '';

    if (STATE.phase === 1) {
      const list = persona.presetInputs.phase1;
      const idx = Math.min(STATE.emotionDumpCount, list.length - 1);
      return list[idx] || '';
    }
    if (STATE.phase === 2) {
      const list = persona.presetInputs.phase2;
      const idx = Math.min(STATE.analysisStepCount, list.length - 1);
      return list[idx] || '';
    }
    if (STATE.phase === 3) {
      const list = persona.presetInputs.phase3;
      if (STATE.actionStepCount < list.length) {
        return list[STATE.actionStepCount];
      }
      return '';
    }
    return '';
  }

  function populatePresetOnInputClick() {
    if (STATE.isRestMode || STATE.isWaitingAi || STATE.isCompleted) return;
    const input = document.getElementById('messageInput');
    if (!input) return;
    if (input.value.trim() !== '') return;

    const preset = getNextPresetUserInput();
    if (preset) {
      input.value = preset;
      autoResizeTextarea(input);
    }
  }

  /* ───────────────────────────────────────────────────────────────────────
   * CHAT RENDERING & SCROLL
   * ─────────────────────────────────────────────────────────────────────── */
  function getCurrentTime() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function scrollChatToElement(el) {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: 'smooth' });
    }
  }

  function formatSimpleMarkdown(raw) {
    return escapeHtml(raw)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>');
  }

  function appendMessage(role, text, isHtml = false) {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return null;
    const time = getCurrentTime();

    const wrapper = document.createElement('div');
    wrapper.className = `flex ${role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up items-end gap-2`;

    if (role === 'ai') {
      wrapper.innerHTML = `
        <div class="w-7 h-7 rounded-full themed-gradient themed-avatar-shadow flex items-center justify-center text-white shrink-0 mb-1">
          ${ICONS.sparklesSm}
        </div>
        <div class="max-w-[85%] flex flex-col items-start">
          <div class="bubble-ai px-3.5 py-2.5 themed-ai-bubble text-slate-800 leading-relaxed text-xs sm:text-[13px] shadow-xs">
            ${isHtml ? text : formatSimpleMarkdown(text)}
          </div>
          <span class="text-[9px] text-slate-400 mt-0.5 ml-1">${time}</span>
        </div>
      `;
    } else {
      wrapper.innerHTML = `
        <div class="max-w-[85%] flex flex-col items-end">
          <div class="bubble-user px-3.5 py-2.5 themed-user-bubble text-white leading-relaxed text-xs sm:text-[13px] font-medium">
            ${escapeHtml(text).replace(/\n/g, '<br/>')}
          </div>
          <span class="text-[9px] text-slate-400 mt-0.5 mr-1">${time}</span>
        </div>
      `;
    }

    chatArea.appendChild(wrapper);
    scrollChatToElement(wrapper);

    STATE.history.push({ role, text, time });
    return wrapper;
  }

  function showTypingIndicator() {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;
    const indicator = document.createElement('div');
    indicator.id = 'typingIndicator';
    indicator.className = 'flex justify-start items-center gap-2 animate-fade-in';
    indicator.innerHTML = `
      <div class="w-7 h-7 rounded-full themed-gradient flex items-center justify-center text-white shrink-0">
        ${ICONS.sparklesSm}
      </div>
      <div class="bubble-ai px-4 py-2.5 themed-ai-bubble rounded-2xl flex items-center space-x-1.5 shadow-xs">
        <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
        <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
        <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
      </div>
    `;
    chatArea.appendChild(indicator);
    scrollChatToElement(indicator);
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
  }

  /* ───────────────────────────────────────────────────────────────────────
   * REST MODE
   * ─────────────────────────────────────────────────────────────────────── */
  function renderRestLandingCard() {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;
    const card = document.createElement('div');
    card.id = 'restLandingCard';
    card.className = 'w-full my-3 p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl shadow-md animate-pop-card space-y-3';

    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-emerald-200 pb-2">
        <div class="flex items-center space-x-1.5 text-emerald-900 font-bold text-xs">
          <span class="text-sm">🌿</span>
          <span>今日はゆっくり心と体を休めよう</span>
        </div>
        <span class="text-[9px] font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">休養中</span>
      </div>
      <p class="text-[11px] text-emerald-800 leading-relaxed">
        分析や対策は進めません。いま最優先すべきは<strong>「心と体を守り、充電すること」</strong>です。
      </p>
      <div class="pt-1">
        <button onclick="resetAll()" class="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition active:scale-95 text-center flex items-center justify-center space-x-1">
          <span>🔄</span>
          <span>心が落ち着いたら再開する</span>
        </button>
      </div>
    `;

    chatArea.appendChild(card);
    scrollChatToElement(card);
  }

  function enterRestMode() {
    STATE.isRestMode = true;

    const banner = document.getElementById('restModeBanner');
    if (banner) banner.classList.remove('hidden');

    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.value = '';
      autoResizeTextarea(messageInput);
      messageInput.placeholder = '🌿 今は休む時間です。画面を閉じて体を休めてね';
      messageInput.disabled = true;
    }

    const btnSend = document.getElementById('btnSend');
    if (btnSend) btnSend.disabled = true;

    renderRestLandingCard();
  }

  function exitRestMode() {
    STATE.isRestMode = false;
    const banner = document.getElementById('restModeBanner');
    if (banner) banner.classList.add('hidden');

    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.disabled = false;
      updateInputPlaceholder();
    }

    const btnSend = document.getElementById('btnSend');
    if (btnSend) btnSend.disabled = false;

    const landingCard = document.getElementById('restLandingCard');
    if (landingCard) landingCard.remove();
  }

  /* ───────────────────────────────────────────────────────────────────────
   * DIALOGUE & PHASE TRANSITION ENGINE
   * ─────────────────────────────────────────────────────────────────────── */
  function handleSend() {
    if (STATE.isRestMode || STATE.isWaitingAi || STATE.isCompleted) return;
    const input = document.getElementById('messageInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    autoResizeTextarea(input);
    sendUserMessage(text);
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function sendUserMessage(text) {
    const persona = getActivePersona();
    appendMessage('user', text);
    STATE.isWaitingAi = true;

    const btnSend = document.getElementById('btnSend');
    if (btnSend) btnSend.disabled = true;

    showTypingIndicator();
    await wait(700 + Math.random() * 250);
    removeTypingIndicator();

    // 明示的な休養ワードが含まれた場合
    if (
      text.includes('泥のように休') ||
      text.includes('画面を閉じて寝る') ||
      text.includes('今日はもう休みたい')
    ) {
      appendMessage(
        'ai',
        '無理しないでね。今日は画面を閉じて、少しでも体を休めよう。\n\nエネルギーを充電することが最優先だよ。また話したくなったら、いつでもここで待っているよ。'
      );
      enterRestMode();
      STATE.isWaitingAi = false;
      return;
    }

    /* ─── PHASE 1: 感情受容 (5回の吐き出しで強制的に状況整理へ移行) ─── */
    if (STATE.phase === 1) {
      STATE.emotionDumpCount += 1;
      const count = STATE.emotionDumpCount;
      const target = PHASE_CONFIG.emotionDumpTarget;
      const replies = persona.phase1Replies;

      if (count < target) {
        const nextColorPos = 1 + count / target;
        animateThemeTo(nextColorPos, 950);

        const reply = replies[Math.min(count - 1, replies.length - 1)];
        appendMessage('ai', reply);

        STATE.isWaitingAi = false;
        if (btnSend) btnSend.disabled = false;
        return;
      } else {
        // 5回目：まず5回目の感情を受容してから、同意なしで強制的にフェーズ2へ移行
        const fifthEmpathy = replies[Math.min(target - 1, replies.length - 1)];
        animateThemeTo(1.92, 600);
        appendMessage('ai', fifthEmpathy);

        await wait(700);
        showTypingIndicator();
        await wait(1000);
        removeTypingIndicator();

        STATE.phase = 2;
        animateThemeTo(2.0, 1000);
        updateInputPlaceholder();
        appendMessage('ai', persona.phase2TransitionMessage);

        STATE.isWaitingAi = false;
        if (btnSend) btnSend.disabled = false;
        return;
      }
    }

    /* ─── PHASE 2: 状況整理 (どこで落ちたか確認 -> 振り返り -> 自己理解4回 -> Phase 3へ) ─── */
    if (STATE.phase === 2) {
      STATE.analysisStepCount += 1;
      const stepCount = STATE.analysisStepCount;
      const target = PHASE_CONFIG.analysisTarget;

      if (stepCount < target) {
        const nextColorPos = 2 + stepCount / target;
        animateThemeTo(nextColorPos, 950);

        const replies = persona.phase2Replies;
        const reply = replies[Math.min(stepCount - 1, replies.length - 1)];
        appendMessage('ai', reply);

        STATE.isWaitingAi = false;
        if (btnSend) btnSend.disabled = false;
        return;
      } else {
        // 6回目を受けて完全にフェーズ3の色(3.0)へ移行
        STATE.phase = 3;
        animateThemeTo(3.0, 1000);
        updateInputPlaceholder();

        appendMessage('ai', persona.phase3SummaryMessage);
        renderPersonaCards(persona);

        STATE.isWaitingAi = false;
        if (btnSend) btnSend.disabled = false;
        return;
      }
    }

    /* ─── PHASE 3: 再行動支援 & ロールプレイ終了 ─── */
    STATE.actionStepCount += 1;
    const presetLen = persona.presetInputs.phase3.length;

    if (STATE.actionStepCount >= presetLen) {
      appendMessage('ai', persona.phase3Replies.ending);
      await wait(600);
      completeRoleplay();
      STATE.isWaitingAi = false;
      return;
    }

    appendMessage('ai', persona.phase3Replies.detail);
    STATE.isWaitingAi = false;
    if (btnSend) btnSend.disabled = false;
  }

  /* ───────────────────────────────────────────────────────────────────────
   * ROLEPLAY COMPLETION
   * ─────────────────────────────────────────────────────────────────────── */
  function completeRoleplay() {
    if (STATE.isCompleted) return;
    STATE.isCompleted = true;

    const banner = document.getElementById('sessionCompleteBanner');
    if (banner) banner.classList.remove('hidden');

    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.value = '';
      autoResizeTextarea(messageInput);
      messageInput.placeholder = '✨ ロールプレイは終了しました。「リセット」からやり直せます';
      messageInput.disabled = true;
    }

    const btnSend = document.getElementById('btnSend');
    if (btnSend) btnSend.disabled = true;

    const btnMic = document.getElementById('btnMic');
    if (btnMic) btnMic.disabled = true;

    renderRoleplayCompleteCard();
  }

  function renderRoleplayCompleteCard() {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;
    const existing = document.getElementById('roleplayCompleteCard');
    if (existing) existing.remove();

    const card = document.createElement('div');
    card.id = 'roleplayCompleteCard';
    card.className = 'w-full my-4 p-4 bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-300 rounded-2xl shadow-lg animate-pop-card space-y-3';
    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-emerald-200 pb-2.5">
        <div class="flex items-center space-x-1.5 text-emerald-900 font-extrabold text-xs">
          <span class="text-base">🎉</span>
          <span>本日のロールプレイ終了</span>
        </div>
        <span class="text-[9px] font-extrabold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">対話完了</span>
      </div>

      <p class="text-[11px] text-slate-700 leading-relaxed">
        用意された対話ステップはすべて完了しました。最後までお話しいただきありがとうございました！
      </p>

      <div class="bg-white/90 p-3 rounded-xl border border-emerald-100 space-y-1.5 text-[10.5px] text-slate-700">
        <div class="font-bold text-emerald-800 flex items-center space-x-1">
          <span>✅</span><span>今日の歩みのまとめ：</span>
        </div>
        <ul class="space-y-1 pl-1">
          <li>・今の感情やモヤモヤをそのまま吐き出して受け止めた</li>
          <li>・どこでつまずいたかを確認し、自分の価値観まで整理した</li>
          <li>・自分の強みに合った次の一歩・具体策が見つかった</li>
        </ul>
      </div>

      <div class="pt-1">
        <button onclick="resetAll()" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md transition active:scale-95 text-center flex items-center justify-center space-x-1.5">
          <span>🔄</span>
          <span>最初からもう一度体験する（リセット）</span>
        </button>
      </div>
    `;

    chatArea.appendChild(card);
    scrollChatToElement(card);
  }

  /* ───────────────────────────────────────────────────────────────────────
   * RESULT CARDS & MODALS (PERSONA DRIVEN)
   * ─────────────────────────────────────────────────────────────────────── */
  function renderPersonaCards(persona) {
    renderSummaryCard(persona.summaryCard);
    setTimeout(() => {
      renderActionCard(persona.actionCard);
    }, 700);
  }

  function renderSummaryCard(data) {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea || !data) return;
    const card = document.createElement('div');
    card.className = 'w-full my-3 p-4 bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50 rounded-2xl border-2 border-indigo-200 shadow-md animate-pop-card space-y-3';

    const evidenceLis = data.evidenceItems.map((item) => `<li>${item}</li>`).join('');
    const axesHtml = data.axes
      .map((ax, i) => {
        if (ax.strike) {
          return `<span class="bg-rose-100 text-rose-800 px-2 py-0.5 rounded font-semibold line-through">${ax.text}</span><span class="text-slate-400 font-bold">➔</span>`;
        }
        return `<span class="${ax.cls} px-2 py-0.5 rounded">${ax.text}</span>`;
      })
      .join('');

    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-indigo-200/80 pb-2">
        <div class="flex items-center space-x-1.5 text-indigo-900 font-bold text-xs">
          <span class="text-sm">⚡</span>
          <span>${data.title}</span>
        </div>
        <span class="text-[9px] font-extrabold bg-indigo-600 text-white px-2 py-0.5 rounded-full animate-pulse-subtle">${data.badge}</span>
      </div>

      <div class="bg-amber-50/90 p-2.5 rounded-xl border border-amber-200 space-y-1">
        <div class="flex items-center space-x-1 text-amber-900 font-bold text-[11px]">
          <span>💡</span>
          <span>あなたのお話から見つかったポイント：</span>
        </div>
        <ul class="text-[10.5px] text-amber-900/90 pl-3 list-disc space-y-0.5 leading-relaxed">
          ${evidenceLis}
        </ul>
      </div>

      <div class="bg-white/95 p-3 rounded-xl border border-indigo-100 shadow-2xs space-y-1">
        <div class="flex items-center space-x-1 text-rose-700 font-bold text-[11px]">
          <span>🎯</span>
          <span>${data.causeLabel}</span>
        </div>
        <p class="text-[11px] text-slate-700 leading-relaxed pl-1">${data.causeHtml}</p>
      </div>

      <div class="bg-white/95 p-3 rounded-xl border border-indigo-100 shadow-2xs space-y-1">
        <div class="flex items-center space-x-1 text-emerald-700 font-bold text-[11px]">
          <span>💎</span>
          <span>${data.strengthLabel}</span>
        </div>
        <p class="text-[11px] text-slate-700 leading-relaxed pl-1">${data.strengthHtml}</p>
      </div>

      <div class="bg-white/95 p-3 rounded-xl border border-indigo-100 shadow-2xs space-y-1">
        <div class="flex items-center space-x-1 text-sky-700 font-bold text-[11px]">
          <span>🔄</span>
          <span>${data.axisLabel}</span>
        </div>
        <div class="pl-1 pt-0.5 flex flex-wrap gap-1.5 text-[10px]">
          ${axesHtml}
        </div>
      </div>
    `;

    chatArea.appendChild(card);
    scrollChatToElement(card);
  }

  function renderActionCard(data) {
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea || !data) return;
    const card = document.createElement('div');
    card.className = 'w-full my-3 p-4 bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 text-white rounded-2xl shadow-xl animate-pop-card space-y-3';

    const bulletsHtml = data.evidenceBullets.map((b) => `<li>${b}</li>`).join('');
    const tipsHtml = data.tipsList.map((t) => `<li>${t}</li>`).join('');

    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-emerald-400/40 pb-2">
        <div class="flex items-center space-x-1.5 font-extrabold text-xs text-yellow-300">
          <span class="text-sm">🏁</span>
          <span>${data.title}</span>
        </div>
        <span class="text-[9px] font-bold bg-yellow-400 text-slate-900 px-2 py-0.5 rounded-full shadow-xs">${data.badge}</span>
      </div>

      <div class="bg-amber-400/20 border-2 border-amber-300/80 rounded-xl p-3 backdrop-blur-md space-y-2">
        <div class="flex items-center space-x-1.5 text-amber-200 font-extrabold text-[11px]">
          <span class="text-xs">🔗</span>
          <span>なぜこの企業・対策をおすすめするのか？</span>
        </div>
        <div class="space-y-1.5 text-[10.5px]">
          <div class="bg-black/35 p-2 rounded-lg border border-white/10">
            <div class="text-amber-300 font-bold mb-0.5 flex items-center space-x-1">
              <span>💬</span>
              <span>さっき話してくれたこと：</span>
            </div>
            <ul class="list-disc pl-4 space-y-0.5 text-slate-200 leading-snug">
              ${bulletsHtml}
            </ul>
          </div>
          <div class="bg-black/35 p-2 rounded-lg border border-white/10">
            <div class="text-emerald-300 font-bold mb-0.5 flex items-center space-x-1">
              <span>🎯</span>
              <span>つながりの解説：</span>
            </div>
            <p class="text-slate-200 leading-snug">${data.logicHtml}</p>
          </div>
        </div>
      </div>

      <div class="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-xs text-emerald-200 flex items-center space-x-1">
            <span>🎯</span>
            <span>${data.tipsTitle}</span>
          </span>
        </div>
        <div class="space-y-1.5 text-[11px] text-emerald-50">
          <p class="text-[10px] text-yellow-200 leading-tight">${data.tipsNote}</p>
          <ul class="list-disc pl-4 space-y-1 text-[10.5px] leading-relaxed">
            ${tipsHtml}
          </ul>
        </div>
      </div>

      <div class="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="font-bold text-xs text-emerald-200 flex items-center space-x-1">
            <span>🏢</span>
            <span>${data.companyTitle}</span>
          </span>
          <span class="text-[9px] bg-emerald-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded">${data.companyMatch}</span>
        </div>
        <div class="text-[11px] text-white space-y-1">
          <p class="text-[10.5px] text-emerald-100 leading-relaxed">
            <strong>【おすすめの理由】</strong>：${data.companyReason}
          </p>
        </div>
      </div>

      <div class="pt-1 flex gap-2">
        <button id="btnStartMockInterview" onclick="startMockInterview()" class="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-900 font-extrabold text-xs shadow-md transition active:scale-95 text-center flex items-center justify-center space-x-1">
          <span>🎯</span>
          <span>${data.simBtnText}</span>
        </button>
        <button onclick="showJobDetailModal()" class="py-2 px-3 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs border border-white/30 transition active:scale-95 text-center">
          ${data.detailBtnText}
        </button>
      </div>
    `;

    chatArea.appendChild(card);
    scrollChatToElement(card);
  }

  /* ───────────────────────────────────────────────────────────────────────
   * MOCK INTERVIEW / ACTION SIMULATION
   * ─────────────────────────────────────────────────────────────────────── */
  async function startMockInterview() {
    const persona = getActivePersona();
    const sim = persona.mockInterview;
    if (!sim) return;

    const btn = document.getElementById('btnStartMockInterview');
    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '0.5';
      btn.textContent = '⏳ シミュレーション中…';
    }

    appendMessage('ai', sim.intro);
    await wait(1200);
    appendMessage('ai', sim.question);
    await wait(800);

    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;
    const choiceWrapper = document.createElement('div');
    choiceWrapper.className = 'flex flex-col gap-2 my-3 animate-pop-card';
    choiceWrapper.id = 'mockInterviewChoices';

    sim.choices.forEach((choice, idx) => {
      const cBtn = document.createElement('button');
      cBtn.className = choice.isPrimary
        ? 'w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 font-bold text-xs shadow-md transition active:scale-95 text-left'
        : 'w-full py-2.5 px-4 rounded-xl bg-white/80 text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition active:scale-95 text-left';
      cBtn.innerHTML = `<span class="block font-extrabold mb-1">${choice.label}</span><span class="block text-[10.5px] font-normal leading-relaxed">${choice.text.substring(0, 62)}…</span>`;
      cBtn.onclick = () => {
        choiceWrapper.remove();
        handleMockAnswer(choice, idx);
      };
      choiceWrapper.appendChild(cBtn);
    });

    chatArea.appendChild(choiceWrapper);
    scrollChatToElement(choiceWrapper);
  }

  async function handleMockAnswer(choice, idx) {
    const persona = getActivePersona();
    const sim = persona.mockInterview;
    appendMessage('user', choice.text);
    await wait(1100);

    appendMessage('ai', idx === 0 ? sim.replyGood : sim.replyNormal);
    await wait(800);
    renderInterviewFeedbackCard(idx);
  }

  function renderInterviewFeedbackCard(answerIdx) {
    const persona = getActivePersona();
    const sim = persona.mockInterview;
    const chatArea = document.getElementById('chatScrollArea');
    if (!chatArea) return;

    const card = document.createElement('div');
    card.className = 'w-full my-3 p-4 bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 text-white rounded-2xl shadow-xl animate-pop-card space-y-3';

    const score = answerIdx === 0 ? 96 : 72;
    const scoreColor = answerIdx === 0 ? 'text-yellow-300' : 'text-orange-300';
    const items = answerIdx === 0 ? sim.feedbackGood : sim.feedbackNormal;
    const evaluation = items.map((it) => `<li>${it}</li>`).join('');

    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-purple-400/40 pb-2">
        <div class="flex items-center space-x-1.5 font-extrabold text-xs text-yellow-200">
          <span class="text-sm">📊</span>
          <span>実践フィードバック</span>
        </div>
        <span class="text-[9px] font-bold bg-yellow-400 text-slate-900 px-2 py-0.5 rounded-full">講評</span>
      </div>

      <div class="text-center py-2">
        <div class="text-[10px] text-purple-200 font-bold">フィット度</div>
        <div class="text-4xl font-black ${scoreColor}" style="text-shadow: 0 0 20px rgba(255,255,255,0.3);">${score}%</div>
      </div>

      <div class="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 space-y-1.5">
        <div class="font-bold text-xs text-purple-200">【評価とポイント】：</div>
        <ul class="list-disc pl-4 space-y-1 text-[10.5px] text-purple-50 leading-relaxed">
          ${evaluation}
        </ul>
      </div>

      <button onclick="completeRoleplay()" class="w-full py-2 px-3 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs border border-white/30 transition active:scale-95 text-center">
        ✨ ここでロールプレイを終了する
      </button>
    `;

    chatArea.appendChild(card);
    scrollChatToElement(card);
  }

  /* ───────────────────────────────────────────────────────────────────────
   * JOB DETAIL MODAL
   * ─────────────────────────────────────────────────────────────────────── */
  function showJobDetailModal() {
    const persona = getActivePersona();
    const jm = persona.jobModal;
    if (!jm) return;

    const existing = document.getElementById('jobDetailModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'jobDetailModal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4';
    modal.style.background = 'rgba(0,0,0,0.6)';
    modal.style.backdropFilter = 'blur(4px)';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[80vh] overflow-y-auto p-5 space-y-4 animate-pop-card">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-base text-slate-800 flex items-center space-x-2">
            <span>🏢</span>
            <span>${jm.title}</span>
          </h3>
          <button onclick="document.getElementById('jobDetailModal').remove()" class="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm font-bold transition">✕</button>
        </div>

        <div class="space-y-3 text-sm text-slate-700">
          <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
            <div class="font-bold text-emerald-800 text-xs mb-1">企業名</div>
            <div class="font-semibold">${jm.name}</div>
          </div>

          <div class="p-3 bg-blue-50 rounded-xl border border-blue-200">
            <div class="font-bold text-blue-800 text-xs mb-1">マッチ度</div>
            <div class="flex items-center space-x-2">
              <div class="text-2xl font-black text-blue-600">${jm.matchScore}</div>
              <div class="text-xs text-blue-600">${jm.matchDesc}</div>
            </div>
          </div>

          <div class="p-3 bg-amber-50 rounded-xl border border-amber-200">
            <div class="font-bold text-amber-800 text-xs mb-1">カルチャー・求める人物像</div>
            <div class="text-xs leading-relaxed">${jm.culture}</div>
          </div>

          <div class="p-3 bg-purple-50 rounded-xl border border-purple-200">
            <div class="font-bold text-purple-800 text-xs mb-1">あなたとのつながり</div>
            <div class="text-xs leading-relaxed">${jm.evidence}</div>
          </div>

          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div class="font-bold text-slate-700 text-xs mb-1">選考スケジュール</div>
            <div class="text-xs leading-relaxed">${escapeHtml(jm.schedule).replace(/\n/g, '<br/>')}</div>
          </div>
        </div>

        <button onclick="document.getElementById('jobDetailModal').remove()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-xs shadow-md transition active:scale-95">
          閉じる
        </button>
      </div>
    `;

    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
  }

  /* ───────────────────────────────────────────────────────────────────────
   * RESET & VOICE SIMULATION
   * ─────────────────────────────────────────────────────────────────────── */
  function resetAll() {
    const persona = getActivePersona();
    exitRestMode();
    STATE.phase = 1;
    STATE.emotionDumpCount = 0;
    STATE.analysisStepCount = 0;
    STATE.actionStepCount = 0;
    STATE.history = [];
    STATE.isWaitingAi = false;
    STATE.isCompleted = false;

    const completeBanner = document.getElementById('sessionCompleteBanner');
    if (completeBanner) completeBanner.classList.add('hidden');

    const btnMic = document.getElementById('btnMic');
    if (btnMic) btnMic.disabled = false;

    const chatArea = document.getElementById('chatScrollArea');
    if (chatArea) chatArea.innerHTML = '';

    const input = document.getElementById('messageInput');
    if (input) {
      input.disabled = false;
      input.value = '';
      autoResizeTextarea(input);
    }

    const btnSend = document.getElementById('btnSend');
    if (btnSend) btnSend.disabled = false;

    animateThemeTo(1.0, 0);
    updateInputPlaceholder();

    if (persona) {
      appendMessage('ai', persona.initialAiMessage);
    }
  }

  function simulateVoiceInput() {
    if (STATE.isRestMode || STATE.isWaitingAi || STATE.isCompleted) return;
    const preset = getNextPresetUserInput();
    if (!preset) return;

    const input = document.getElementById('messageInput');
    if (!input) return;
    input.value = '';
    autoResizeTextarea(input);
    let i = 0;
    const timer = setInterval(() => {
      if (i < preset.length) {
        input.value += preset[i];
        autoResizeTextarea(input);
        i++;
      } else {
        clearInterval(timer);
      }
    }, 28);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, (tag) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;',
      }[tag] || tag)
    );
  }

  // Expose handlers used by inline HTML attributes and tests
  window.handleSend = handleSend;
  window.resetAll = resetAll;
  window.startMockInterview = startMockInterview;
  window.showJobDetailModal = showJobDetailModal;
  window.completeRoleplay = completeRoleplay;
  window.__APP_STATE__ = STATE;
  window.__PHASE_CONFIG__ = PHASE_CONFIG;
  window.__getNextPresetUserInput = getNextPresetUserInput;
})();
