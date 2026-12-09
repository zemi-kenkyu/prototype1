
    /* ───────────────────────────────────────────────────────────────────────
     * INLINED SVG ICONS (100% Reliable without external CDN)
     * ─────────────────────────────────────────────────────────────────────── */
    const ICONS = {
      sparkles: `<svg class="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
      sparklesSm: `<svg class="w-3.5 h-3.5 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
      target: `<svg class="w-3.5 h-3.5 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      compass: `<svg class="w-3.5 h-3.5 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      award: `<svg class="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`,
      shield: `<svg class="w-3.5 h-3.5 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    };

    /* ───────────────────────────────────────────────────────────────────────
     * STATE MANAGEMENT
     * ─────────────────────────────────────────────────────────────────────── */
    const STATE = {
      phase: 1, // 1: 感情受容, 2: 状況整理, 3: 再行動支援
      aiMode: 'mock', // 'mock' | 'gemini' | 'openai'
      apiKey: '',
      history: [],
      turnCountInPhase: 0,
      userTriageData: {
        desireLevel: null,  // 第一志望 / 第二・三志望 / 持ち駒
        stage: null,        // ES / 一次・二次 / 最終面接
        nextSchedule: null, // 明日・明後日 / 今週中 / 直近なし
        bottleneck: null,   // 構造化された敗因
      },
      isWaitingAi: false,
    };

    /* ─── INITIAL WELCOME MESSAGES PER PHASE ─── */
    const INITIAL_MESSAGES = {
      1: {
        role: 'ai',
        text: 'お疲れさまでした……。不採用（お祈り）のメールを開く瞬間、心臓がギュッとなるよね。\n\n今は無理に前を向いたり、反省なんて一切しなくて大丈夫。\nまずはどれだけ悔しかったか、腹が立ったか、そのままの気持ちをここで吐き出してね。誰もあなたを否定しないからね。',
        time: getCurrentTime(),
      }
    };

    /* ─── QUICK REPLY CHIPS CONFIGURATION ─── */
    const QUICK_CHIPS = {
      phase1: [
        { label: '💔 もう就活やめたい…', text: 'もう就活やめたい…自分を全否定されたみたいで涙が出てくる' },
        { label: '😣 何がダメだったんだろう', text: '何がダメだったんだろう。あんなに準備したのに悔しすぎる' },
        { label: '🤐 誰にも相談できない', text: '親や友達には受かった風に話してて、落ちたなんて誰にも相談できない' },
        { label: '🍵 少し落ち着いてきた', text: '少し話して気持ちが落ち着いてきたよ。状況を整理したいな', action: 'goto_phase2' },
      ],
      phase2_desire: [
        { label: '👑 第一志望群だった…', text: '実は第一志望群で、どうしても入りたい会社だったんだ…' },
        { label: '🥈 第二・第三志望だった', text: '第二・第三志望くらいで、受かっておきたかった企業だった' },
        { label: '📖 業界研究・練習だった', text: '業界研究や面接練習を兼ねて受けていた企業だった' },
      ],
      phase2_stage: [
        { label: '🚪 最終面接で落ちた', text: '最終面接まで行って落ちてしまった…役員と合わなかったのかな' },
        { label: '👥 一次・二次面接で落ちた', text: '一次・二次面接で落ちた。うまく受け答えできなかった気がする' },
        { label: '📄 書類・ES選考で落ちた', text: 'ES（書類選考）で落ちた。何千字も書いたのにショック…' },
      ],
      phase2_schedule: [
        { label: '⚡ 明日・明後日に別面接がある', text: '実は明日・明後日に別の企業の面接があるんだ…切り替えなきゃ' },
        { label: '📅 今週末〜来週に選考あり', text: '今週末から来週にかけて数社の選考やES提出が控えてる' },
        { label: '🛋 直近は特に予定なし', text: '直近数日は特に面接などの予定は入っていないよ' },
      ],
      phase3: [
        { label: '📋 敗因の構造化メモを見る', text: '今回の選考の敗因を人格否定ではなく、客観的に言語化してほしい' },
        { label: '🧭 おすすめの企業軸を知りたい', text: '自分のようなタイプが評価されやすい企業の軸や業界を教えて' },
        { label: '⚔️ 次回面接の武器カード', text: '次回の面接でリベンジするための具体的な武器カードがほしい' },
        { label: '🔄 最初からやり直す', text: '気持ちをもう一度最初から整理したいな', action: 'reset' }
      ]
    };

    /* ─── THEME CONFIGURATION FOR 3 PHASES ─── */
    const THEMES = {
      1: {
        name: '感情受容',
        badge: '① 感情受容',
        subtitle: '悔しさを吐き出して心を整える',
        appBg: '#FAF8F5',
        headerBorder: 'border-orange-100',
        badgeClass: 'bg-orange-100 text-orange-700',
        activeTabBg: 'bg-orange-50 border-orange-300 text-orange-700 shadow-xs',
        inactiveTabBg: 'bg-slate-50 border-slate-200 text-slate-400',
        avatarGrad: 'from-amber-500 to-orange-400 shadow-orange-300/50',
        btnSendBg: 'bg-orange-500 hover:bg-orange-600 shadow-orange-300',
        inputPlaceholder: '今は無理に前を向かなくて大丈夫。悔しさを吐き出してね',
        userBubbleBg: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-orange-200',
        aiBubbleBg: 'bg-white text-slate-800 border border-orange-100/60 shadow-xs',
      },
      2: {
        name: '状況整理',
        badge: '② 状況トリアージ',
        subtitle: '志望度と直近スケジュールを冷静に整理',
        appBg: '#F3F6FA',
        headerBorder: 'border-blue-100',
        badgeClass: 'bg-blue-100 text-blue-700',
        activeTabBg: 'bg-blue-50 border-blue-300 text-blue-700 shadow-xs',
        inactiveTabBg: 'bg-slate-50 border-slate-200 text-slate-400',
        avatarGrad: 'from-blue-500 to-indigo-500 shadow-blue-300/50',
        btnSendBg: 'bg-blue-600 hover:bg-blue-700 shadow-blue-300',
        inputPlaceholder: '志望度や落ちた選考段階、直近の他社予定を教えてね',
        userBubbleBg: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-blue-200',
        aiBubbleBg: 'bg-white text-slate-800 border border-blue-100/60 shadow-xs',
      },
      3: {
        name: '再行動支援',
        badge: '③ 再行動支援',
        subtitle: '失敗を構造化し、次の武器と企業軸をつくる',
        appBg: '#F0F9F5',
        headerBorder: 'border-emerald-100',
        badgeClass: 'bg-emerald-100 text-emerald-700',
        activeTabBg: 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs',
        inactiveTabBg: 'bg-slate-50 border-slate-200 text-slate-400',
        avatarGrad: 'from-emerald-500 to-teal-500 shadow-emerald-300/50',
        btnSendBg: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-300',
        inputPlaceholder: '次の企業への対策や、自己分析のアップデートを深めよう',
        userBubbleBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-200',
        aiBubbleBg: 'bg-white text-slate-800 border border-emerald-100/60 shadow-xs',
      }
    };

    /* ───────────────────────────────────────────────────────────────────────
     * INITIALIZATION
     * ─────────────────────────────────────────────────────────────────────── */
    function initApp() {
      // Load saved settings if any
      const savedKey = localStorage.getItem('restart_ai_key');
      const savedMode = localStorage.getItem('restart_ai_mode');
      if (savedKey) {
        STATE.apiKey = savedKey;
        const el = document.getElementById('apiKeyInput');
        if (el) el.value = savedKey;
      }
      if (savedMode) {
        STATE.aiMode = savedMode;
        const el = document.getElementById('aiModeSelect');
        if (el) el.value = savedMode;
        if (savedMode !== 'mock') {
          const sec = document.getElementById('apiKeySection');
          if (sec) sec.classList.remove('hidden');
        }
      }

      // Settings listeners
      const aiModeSelect = document.getElementById('aiModeSelect');
      if (aiModeSelect) {
        aiModeSelect.addEventListener('change', (e) => {
          STATE.aiMode = e.target.value;
          localStorage.setItem('restart_ai_mode', e.target.value);
          const sec = document.getElementById('apiKeySection');
          if (sec) {
            if (e.target.value === 'mock') {
              sec.classList.add('hidden');
            } else {
              sec.classList.remove('hidden');
            }
          }
        });
      }

      const apiKeyInput = document.getElementById('apiKeyInput');
      if (apiKeyInput) {
        apiKeyInput.addEventListener('input', (e) => {
          STATE.apiKey = e.target.value.trim();
          localStorage.setItem('restart_ai_key', STATE.apiKey);
        });
      }

      const btnSettings = document.getElementById('btnSettings');
      if (btnSettings) {
        btnSettings.addEventListener('click', () => {
          toggleSettingsModal(true);
        });
      }

      const btnReset = document.getElementById('btnReset');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          resetAll();
        });
      }

      const btnAutoDemo = document.getElementById('btnAutoDemo');
      if (btnAutoDemo) {
        btnAutoDemo.addEventListener('click', () => {
          runAutoDemoStory();
        });
      }

      const btnMic = document.getElementById('btnMic');
      if (btnMic) {
        btnMic.addEventListener('click', () => {
          toggleSpeechRecognition();
        });
      }

      // Start in Phase 1
      setPhase(1, false);
      appendMessage(INITIAL_MESSAGES[1].role, INITIAL_MESSAGES[1].text);
      updateQuickChips();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }

    /* ───────────────────────────────────────────────────────────────────────
     * PHASE SWITCHING & THEME DYNAMICS
     * ─────────────────────────────────────────────────────────────────────── */
    function setPhase(newPhase, announce = true) {
      STATE.phase = newPhase;
      STATE.turnCountInPhase = 0;
      const theme = THEMES[newPhase];

      // Update Root BG
      const appRoot = document.getElementById('appRoot');
      appRoot.style.backgroundColor = theme.appBg;

      // Update Badges & Subtitle
      const phaseBadge = document.getElementById('phaseBadge');
      phaseBadge.textContent = theme.badge;
      phaseBadge.className = `text-[10px] font-semibold px-2 py-0.5 rounded-full ${theme.badgeClass}`;

      document.getElementById('headerSubtitle').textContent = theme.subtitle;

      // Update Tabs styling
      for (let i = 1; i <= 3; i++) {
        const tab = document.getElementById(`stepTab-${i}`);
        if (i === newPhase) {
          tab.className = `group flex flex-col items-center py-1.5 px-1 rounded-xl transition-all duration-300 text-center ${theme.activeTabBg}`;
          tab.querySelector('span:first-child').className = `w-4 h-4 rounded-full ${theme.btnSendBg.split(' ')[0]} text-white flex items-center justify-center text-[10px] font-bold shadow-xs`;
        } else if (i < newPhase) {
          tab.className = `group flex flex-col items-center py-1.5 px-1 rounded-xl transition-all duration-300 text-center bg-white/70 border border-slate-200 text-slate-500`;
          tab.querySelector('span:first-child').className = `w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold`;
          tab.querySelector('span:first-child').innerHTML = '✓';
        } else {
          tab.className = `group flex flex-col items-center py-1.5 px-1 rounded-xl transition-all duration-300 text-center ${theme.inactiveTabBg}`;
          tab.querySelector('span:first-child').className = `w-4 h-4 rounded-full bg-slate-300 text-slate-600 flex items-center justify-center text-[10px]`;
          tab.querySelector('span:first-child').innerHTML = i;
        }
      }

      // Update Send button & Avatar gradient
      const btnSend = document.getElementById('btnSend');
      btnSend.className = `flex items-center space-x-1 px-3.5 py-2.5 rounded-2xl ${theme.btnSendBg} text-white font-bold text-xs transition shrink-0 active:scale-95 disabled:opacity-50`;

      const avatar = document.getElementById('statusAvatar');
      avatar.className = `w-8 h-8 rounded-full bg-gradient-to-tr ${theme.avatarGrad} flex items-center justify-center text-white shadow-sm shrink-0`;

      // Update Input Placeholder
      document.getElementById('messageInput').placeholder = theme.inputPlaceholder;

      // Announce phase change via AI message if requested
      if (announce) {
        if (newPhase === 2) {
          appendMessage('ai', '気持ちを吐き出してくれてありがとう。少し心の波が引いてきたかな。\n\n次は【状況のトリアージ】をしよう。まずは「落ちた企業の志望度」や「選考フェーズ」、そして「直近に他社の面接が控えているか」を下の選択肢から教えてね。');
        } else if (newPhase === 3) {
          appendMessage('ai', '状況が整理できたね！素晴らしいよ。\n\nここからは【失敗の構造化と再挑戦】のステップに進もう。落ちたのはあなたの人格のせいではなく、単なる「企業カルチャーやすり合わせの角度」のズレに過ぎないんだ。\n\n今回の振り返りを元に、あなたの「武器カード」と「おすすめの企業軸」をまとめたサマリーカードを生成したよ！');
          renderPhase3SummaryCard();
        }
      }

      updateQuickChips();
    }

    /* ───────────────────────────────────────────────────────────────────────
     * CHAT RENDERING
     * ─────────────────────────────────────────────────────────────────────── */
    function getCurrentTime() {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    function appendMessage(role, text, isHtml = false) {
      const chatArea = document.getElementById('chatScrollArea');
      const time = getCurrentTime();
      const theme = THEMES[STATE.phase];

      const wrapper = document.createElement('div');
      wrapper.className = `flex ${role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up items-end gap-2`;

      if (role === 'ai') {
        wrapper.innerHTML = `
          <div class="w-7 h-7 rounded-full bg-gradient-to-tr ${theme.avatarGrad} flex items-center justify-center text-white shrink-0 shadow-xs mb-1">
            ${ICONS.sparklesSm}
          </div>
          <div class="max-w-[82%] flex flex-col items-start">
            <div class="bubble-ai px-3.5 py-2.5 ${theme.aiBubbleBg} text-slate-800 leading-relaxed text-xs sm:text-[13px] shadow-xs">
              ${isHtml ? text : escapeHtml(text).replace(/\n/g, '<br/>')}
            </div>
            <span class="text-[9px] text-slate-400 mt-0.5 ml-1">${time}</span>
          </div>
        `;
      } else {
        wrapper.innerHTML = `
          <div class="max-w-[82%] flex flex-col items-end">
            <div class="bubble-user px-3.5 py-2.5 ${theme.userBubbleBg} leading-relaxed text-xs sm:text-[13px] shadow-sm font-medium">
              ${escapeHtml(text).replace(/\n/g, '<br/>')}
            </div>
            <span class="text-[9px] text-slate-400 mt-0.5 mr-1">${time}</span>
          </div>
        `;
      }

      chatArea.appendChild(wrapper);
      chatArea.scrollTop = chatArea.scrollHeight;

      // Keep in state history
      STATE.history.push({ role, text, time });
    }

    function showTypingIndicator() {
      const chatArea = document.getElementById('chatScrollArea');
      const theme = THEMES[STATE.phase];
      const indicator = document.createElement('div');
      indicator.id = 'typingIndicator';
      indicator.className = 'flex justify-start items-center gap-2 animate-fade-in';
      indicator.innerHTML = `
        <div class="w-7 h-7 rounded-full bg-gradient-to-tr ${theme.avatarGrad} flex items-center justify-center text-white shrink-0">
          ${ICONS.sparklesSm}
        </div>
        <div class="bubble-ai px-4 py-2.5 bg-white border border-slate-100 rounded-2xl flex items-center space-x-1.5 shadow-xs">
          <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
          <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
          <div class="w-2 h-2 rounded-full bg-slate-400 typing-dot"></div>
        </div>
      `;
      chatArea.appendChild(indicator);
      chatArea.scrollTop = chatArea.scrollHeight;
    }

    function removeTypingIndicator() {
      const indicator = document.getElementById('typingIndicator');
      if (indicator) indicator.remove();
    }

    /* ─── QUICK CHIPS UPDATE ─── */
    function updateQuickChips() {
      const chipBar = document.getElementById('quickReplyBar');
      chipBar.innerHTML = '';

      let chips = [];
      if (STATE.phase === 1) {
        chips = QUICK_CHIPS.phase1;
      } else if (STATE.phase === 2) {
        if (!STATE.userTriageData.desireLevel) {
          chips = QUICK_CHIPS.phase2_desire;
        } else if (!STATE.userTriageData.stage) {
          chips = QUICK_CHIPS.phase2_stage;
        } else {
          chips = QUICK_CHIPS.phase2_schedule;
        }
      } else if (STATE.phase === 3) {
        chips = QUICK_CHIPS.phase3;
      }

      chips.forEach(chip => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95 shadow-xs flex items-center space-x-1 ${
          STATE.phase === 1 
            ? 'bg-orange-50/90 border-orange-200 text-orange-800 hover:bg-orange-100'
            : STATE.phase === 2
            ? 'bg-blue-50/90 border-blue-200 text-blue-800 hover:bg-blue-100'
            : 'bg-emerald-50/90 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
        }`;
        btn.innerHTML = `<span>${chip.label}</span>`;
        btn.onclick = () => {
          if (chip.action === 'goto_phase2') {
            setPhase(2);
          } else if (chip.action === 'reset') {
            resetAll();
          } else {
            sendUserMessage(chip.text);
          }
        };
        chipBar.appendChild(btn);
      });
    }

    /* ───────────────────────────────────────────────────────────────────────
     * USER INTERACTION & AI RESPONSE ENGINE
     * ─────────────────────────────────────────────────────────────────────── */
    function handleSend() {
      const input = document.getElementById('messageInput');
      const text = input.value.trim();
      if (!text || STATE.isWaitingAi) return;
      input.value = '';
      sendUserMessage(text);
    }

    async function sendUserMessage(text) {
      appendMessage('user', text);
      STATE.turnCountInPhase++;
      STATE.isWaitingAi = true;
      showTypingIndicator();

      // Check triage updates in Phase 2
      if (STATE.phase === 2) {
        if (!STATE.userTriageData.desireLevel) {
          STATE.userTriageData.desireLevel = text.includes('第一志望') ? '第一志望' : '第二・三志望';
        } else if (!STATE.userTriageData.stage) {
          STATE.userTriageData.stage = text.includes('最終') ? '最終面接' : (text.includes('書類') || text.includes('ES') ? 'ES選考' : '一次・二次面接');
        } else if (!STATE.userTriageData.nextSchedule) {
          STATE.userTriageData.nextSchedule = text.includes('明日') || text.includes('明後日') ? '直近あり' : '直近なし';
        }
      }

      // Generate AI response
      try {
        let reply = '';
        if (STATE.aiMode === 'gemini' && STATE.apiKey) {
          reply = await fetchGeminiResponse(text);
        } else if (STATE.aiMode === 'openai' && STATE.apiKey) {
          reply = await fetchOpenAiResponse(text);
        } else {
          // Realistic Mock Engine with deliberate human-like pause
          await new Promise(r => setTimeout(r, 800 + Math.random() * 500));
          reply = generateMockResponse(text);
        }

        removeTypingIndicator();
        appendMessage('ai', reply);

        // Check auto-progression triggers
        if (STATE.phase === 1 && STATE.turnCountInPhase >= 2) {
          // After 2 empathy turns, show gentle transition prompt
          setTimeout(() => {
            appendMessage('ai', 'たくさん話してくれて本当にありがとう。悔しさや悲しさは、それだけあなたが真剣に就活と向き合ってきた証拠だよ。\n\nもし「少しだけ頭の整理をしてみたいかも」と思えたら、上の【② 状況整理】タブを押すか、下のボタンを押してみてね。もちろん、まだ吐き出し足りなければ何度でも愚痴って大丈夫だよ。');
            updateQuickChips();
          }, 700);
        } else if (STATE.phase === 2 && STATE.userTriageData.desireLevel && STATE.userTriageData.stage && STATE.userTriageData.nextSchedule) {
          // Phase 2 completed -> prompt to phase 3
          setTimeout(() => {
            appendMessage('ai', '状況がすごくクリアになったよ！\n直近のタスクと心の状態に応じた「今日の行動指針」が固まったね。\n\n次は今回の経験を次の内定につなげるための【③ 再行動支援（敗因の構造化・武器カード）】を作成しよう！準備はいいかな？');
            // Show trigger button
            const chipBar = document.getElementById('quickReplyBar');
            chipBar.innerHTML = `
              <button onclick="setPhase(3)" class="px-4 py-2 rounded-full text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md active:scale-95 animate-pulse-subtle flex items-center space-x-1.5">
                <span>③ 再行動支援に進んで武器カードを見る ➔</span>
              </button>
            `;
          }, 800);
        } else {
          updateQuickChips();
        }

      } catch (err) {
        removeTypingIndicator();
        console.error('API Error:', err);
        appendMessage('ai', `⚠️ 接続エラーが発生したため、内蔵アシスタントに切り替えました。\n\n${generateMockResponse(text)}`);
        updateQuickChips();
      } finally {
        STATE.isWaitingAi = false;
      }
    }

    /* ─── REALISTIC MOCK RESPONSE GENERATOR ─── */
    function generateMockResponse(userText) {
      if (STATE.phase === 1) {
        if (userText.includes('やめたい') || userText.includes('全否定') || userText.includes('涙')) {
          return '「自分を否定された」って感じちゃうよね……。あんなに自分の過去や考えをさらけ出して準備したのに、たった通の定型文メールで弾かれたら、心折れるのが当たり前だよ。\n\nいまは前なんて絶対向かなくていい。今夜は就活のこと一切忘れて、好きな動画見るか、美味しいアイスでも食べて自分を甘やかしてあげて。';
        }
        if (userText.includes('何がダメ') || userText.includes('悔しい') || userText.includes('準備したのに')) {
          return 'あんなに自己分析も面接練習も重ねて臨んだんだもんね……。悔しくないはずがないよ。\n\nでもね、まずこれだけは忘れないで。不採用は「あなたの人間性や能力がダメ」だったんじゃなくて、単に「その会社の今の枠とパズルの形が合わなかっただけ」なんだよ。悔しい気持ち、全部ここに置いていっていいからね。';
        }
        if (userText.includes('相談できない') || userText.includes('親') || userText.includes('友達')) {
          return '周りには受かったふりをしなきゃいけないの、本当に苦しいし孤独だったよね……。「順調？」って聞かれるたびに胸が痛くなる気持ち、痛いほどわかるよ。\n\nここでは誰にも見られないし、カッコつける必要もゼロだから。弱音も愚痴も、全部受け止めるからね。';
        }
        return 'その気持ち、教えてくれてありがとう。すごく胸に刺さったよ。就活って、見えないところで一人で戦う時間が長すぎるよね。\n\nその悔しさもモヤモヤも、全部自然な反応だよ。もっと吐き出したい感情があれば、どんな些細なことでも教えてね。';
      }

      if (STATE.phase === 2) {
        if (userText.includes('第一志望')) {
          return '第一志望だったんだね……。一番行きたかった場所だからこそ、ショックの深さも計り知れないよね。\n\n次に確認したいのは、今回の選考段階（書類・一次・最終）はどこだったかな？それによって振り返るべきポイントが変わってくるよ。';
        }
        if (userText.includes('最終面接')) {
          return '最終面接まで残ったんだね……！そこまで行けたのは、あなたの実力やポテンシャルが間違いなく評価されていた証拠だよ。最終はカルチャーマッチや役員の直感など運要素も本当に大きいんだ。\n\nちなみに、明日や今週中に「別の企業の面接やES締切」は控えているかな？タスクの重なり具合を整理しよう。';
        }
        if (userText.includes('明日') || userText.includes('明後日')) {
          return '【緊急トリアージ判定：直近リカバリー優先】\n明日・明後日に面接があるんだね！これは一番きついタイミングだ……。\n\n提案だけど、今日は今回の落ちた理由を深掘りするのは一旦ストップしよう！今夜は十分な睡眠を最優先して、明日の面接直前に「この会社で話したい3つのキーワード」だけ見直して臨むのがベストだよ。省エネで行こう。';
        }
        if (userText.includes('予定なし') || userText.includes('空いてる')) {
          return '【トリアージ判定：徹底休養ファースト】\n直近の差し迫った選考がないなら、本当に良かった！\n今日は絶対に就活サイトを開かず、心と身体を休める日にしよう。明日以降、気持ちが回復してから一緒に客観的な振り返りを進めようね。';
        }
        return '状況を教えてくれてありがとう。志望度と今後のスケジュールを整理できたことで、「今日何をすべきか・何をしないべきか」が明確になってきたね。';
      }

      if (STATE.phase === 3) {
        if (userText.includes('企業軸') || userText.includes('おすすめ')) {
          return '今回の選考を踏まえて、あなたにフィットするおすすめ企業軸をアップデートしたよ！\n\n🎯 おすすめの軸：\n1. 「減点方式の大手」より「個人の挑戦やプロセスを評価する成長ベンチャー・メガベンチャー」\n2. 「定型的な志望動機」よりも「独自の探求心・ロジカルな思考力」を重視するSaaS・コンサル・企画職\n\n今のあなたの持ち味なら、こちらの土俵の方が圧倒的に刺さりやすいよ！';
        }
        if (userText.includes('武器カード') || userText.includes('テンプレート') || userText.includes('次回')) {
          return '次回の面接で使える「必勝武器カード（逆質問テンプレート）」を授けるね！\n\n⚔️ 武器カード：\n面接の最後に「御社で最も成果を出している若手社員に共通する思考の癖や行動特性は何ですか？」と逆質問してみて。\n意欲だけでなく、組織に馴染もうとする高い解像度をアピールできるよ！';
        }
        return '一歩一歩、確実に前に進んでいるよ。一度の不採用は、未来の「もっと自分に合う最高の企業」に出会うための道順にすぎないからね。応援しているよ！';
      }

      return 'うんうん、その調子で整理していこうね。';
    }

    /* ─── PHASE 3 SUMMARY CARD (RICH COMPONENT WITH DIRECT SVG) ─── */
    function renderPhase3SummaryCard() {
      const chatArea = document.getElementById('chatScrollArea');
      const card = document.createElement('div');
      card.className = 'w-full my-3 p-3.5 sm:p-4 bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50 rounded-2xl border border-emerald-200 shadow-md animate-slide-up space-y-3';
      card.innerHTML = `
        <div class="flex items-center justify-between border-b border-emerald-200/70 pb-2">
          <div class="flex items-center space-x-1.5 text-emerald-800 font-bold text-xs">
            ${ICONS.award}
            <span>選考振り返り＆リスタート武器カード</span>
          </div>
          <span class="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">構造化完了</span>
        </div>

        <!-- 1. 敗因の構造化メモ -->
        <div class="bg-white/90 p-3 rounded-xl border border-emerald-100 shadow-xs space-y-1">
          <div class="flex items-center space-x-1 text-slate-800 font-bold text-[11px]">
            <span class="text-rose-500 font-bold">🎯</span>
            <span>① 今回の敗因・構造化（アンマッチの因数分解）</span>
          </div>
          <p class="text-[11px] text-slate-600 leading-relaxed pl-1">
            ❌ <strong>誤った反省</strong>：「自分の能力や人格が足りなかった」<br/>
            ⭕ <strong>構造的な真因</strong>：企業側の求める「即戦力・型にはまった協調性」と、あなたの持つ「独自の発想力・本質志向」の方向性のすり合わせ不足。
          </p>
        </div>

        <!-- 2. 自己分析のアップデート -->
        <div class="bg-white/90 p-3 rounded-xl border border-emerald-100 shadow-xs space-y-1">
          <div class="flex items-center space-x-1 text-slate-800 font-bold text-[11px]">
            <span class="text-amber-500 font-bold">💎</span>
            <span>② 発掘された潜在的強み（あなたの武器）</span>
          </div>
          <p class="text-[11px] text-slate-600 leading-relaxed pl-1">
            ・不採用の悔しさを言語化できる<strong>内省力と素直さ</strong><br/>
            ・決まりきった回答にとどまらない<strong>論理的探究心と熱量</strong>
          </p>
        </div>

        <!-- 3. おすすめ企業軸 -->
        <div class="bg-white/90 p-3 rounded-xl border border-emerald-100 shadow-xs space-y-1">
          <div class="flex items-center space-x-1 text-slate-800 font-bold text-[11px]">
            <span class="text-sky-500 font-bold">🧭</span>
            <span>③ 次のおすすめ企業軸・検索条件</span>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-1 pl-1">
            <span class="text-[10px] bg-sky-100 text-sky-800 font-semibold px-2 py-0.5 rounded-md">#自走力重視のSaaS・ITベンチャー</span>
            <span class="text-[10px] bg-indigo-100 text-indigo-800 font-semibold px-2 py-0.5 rounded-md">#加点方式のカルチャー</span>
            <span class="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-md">#若手裁量権大の事業開発</span>
          </div>
        </div>

        <!-- 4. 次回面接の重点アクション -->
        <div class="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-3 rounded-xl shadow-xs space-y-1">
          <div class="flex items-center space-x-1 font-bold text-[11px]">
            <span>⚔️</span>
            <span>次回面接の必勝ワンアクション</span>
          </div>
          <p class="text-[11px] leading-relaxed text-emerald-50 pl-1">
            冒頭の自己紹介で「私は〜な環境で一番自走力を発揮できるタイプです」と、自分の強みのカルチャー適合を先手を打って宣言する！
          </p>
        </div>
      `;
      chatArea.appendChild(card);
      chatArea.scrollTop = chatArea.scrollHeight;
    }

    /* ─── REAL LLM CALLS (GEMINI / OPENAI) ─── */
    async function fetchGeminiResponse(userPrompt) {
      const apiKey = STATE.apiKey;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
      
      const systemInstruction = `
あなたは就活で不採用（お祈り）を受け取って精神的に傷ついている大学生を伴走支援する専属のAIメンター「就活リスタートAI」です。
現在ユーザーは【フェーズ${STATE.phase}】にいます。

【フェーズ1：感情受容モード】
- 正論、説教、根拠のない励まし（次があるよ、切り替えよう等）は絶対に言わない。
- ユーザーの悲しみ、悔しさ、怒り、孤立感を徹底的に共感・全肯定し、ねぎらう。
- 温かい飲み物を飲む、今日は休むなどの気晴らしや休息を促す。

【フェーズ2：状況トリアージモード】
- 志望度、落ちた選考段階、他社の直近予定を整理する。
- 直近に面接があるなら「緊急リカバリーモード」、ないなら「徹底休養モード」を提示する。

【フェーズ3：失敗の構造化＆再行動支援モード】
- 人格否定を解体し、「企業とのすり合わせ・角度のズレ」として論理的に構造化する。
- アップデートされた自己分析と、次に受けるべき企業軸を提示する。

トーン：親身で温かい先輩・頼れるキャリアカウンセラー（敬体）。親しみやすく、圧迫感を与えない文体で200〜300字程度で返答してください。
      `.trim();

      const body = {
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemInstruction}\n\nユーザーの発言: ${userPrompt}` }]
          }
        ]
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `HTTP error ${res.status}`);
      }

      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '返答の生成に失敗しました。';
    }

    async function fetchOpenAiResponse(userPrompt) {
      const apiKey = STATE.apiKey;
      const url = 'https://api.openai.com/v1/chat/completions';

      const systemPrompt = `
あなたは就職活動で不採用通知を受け取り傷ついた大学生を支援する「就活リスタートAI」です。
現在のフェーズは【フェーズ${STATE.phase}】です。
フェーズ1では説教や安易な励ましを禁止し徹底共感してください。
フェーズ2では志望度や直近の選考スケジュールを元にトリアージしてください。
フェーズ3では人格否定ではなく企業とのアンマッチとして構造化してください。
親身で温かい口調で返答してください。
      `.trim();

      const messages = [
        { role: 'system', content: systemPrompt },
        ...STATE.history.slice(-4).map(h => ({ role: h.role === 'ai' ? 'assistant' : 'user', content: h.text })),
        { role: 'user', content: userPrompt }
      ];

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: messages,
          temperature: 0.7,
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `HTTP error ${res.status}`);
      }

      const data = await res.json();
      return data.choices?.[0]?.message?.content || '返答の生成に失敗しました。';
    }

    /* ─── SPEECH RECOGNITION (VOICE INPUT) ─── */
    let recognition = null;
    let isRecording = false;

    function toggleSpeechRecognition() {
      if (isRecording) {
        stopSpeechRecognition();
        return;
      }

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        simulateVoiceInput();
        return;
      }

      try {
        recognition = new SpeechRecognition();
        recognition.lang = 'ja-JP';
        recognition.interimResults = true;
        recognition.continuous = false;

        recognition.onstart = () => {
          isRecording = true;
          document.getElementById('micIndicator').classList.remove('hidden');
          document.getElementById('btnMic').classList.add('bg-rose-100', 'text-rose-600', 'border-rose-300');
        };

        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          document.getElementById('messageInput').value = transcript;
        };

        recognition.onerror = (e) => {
          console.warn('Speech recognition error:', e);
          stopSpeechRecognition();
        };

        recognition.onend = () => {
          stopSpeechRecognition();
        };

        recognition.start();
      } catch (e) {
        console.warn('Speech recognition failed to start:', e);
        simulateVoiceInput();
      }
    }

    function stopSpeechRecognition() {
      isRecording = false;
      document.getElementById('micIndicator').classList.add('hidden');
      document.getElementById('btnMic').classList.remove('bg-rose-100', 'text-rose-600', 'border-rose-300');
      if (recognition) {
        try { recognition.stop(); } catch(e){}
      }
    }

    function simulateVoiceInput() {
      const demoVoiceTexts = [
        '第一志望の最終面接で落ちて本当に悔しい…何がいけなかったんだろう',
        'もう就活疲れたよ…自分を全否定された気分で立ち直れない',
        '明日も別の会社の面接があるのに全然やる気が出ない…どうしよう',
      ];
      const randomText = demoVoiceTexts[Math.floor(Math.random() * demoVoiceTexts.length)];
      
      const input = document.getElementById('messageInput');
      input.value = '';
      document.getElementById('micIndicator').classList.remove('hidden');
      
      let i = 0;
      const timer = setInterval(() => {
        if (i < randomText.length) {
          input.value += randomText[i];
          i++;
        } else {
          clearInterval(timer);
          setTimeout(() => {
            document.getElementById('micIndicator').classList.add('hidden');
          }, 500);
        }
      }, 50);
    }

    /* ─── AUTO DEMO STORY MODE (FULL WALKTHROUGH) ─── */
    async function runAutoDemoStory() {
      if (STATE.isWaitingAi) return;
      
      const btn = document.getElementById('btnAutoDemo');
      const originalHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-ping mr-1"></span><span>デモ再生中…</span>`;
        btn.classList.add('opacity-80', 'pointer-events-none');
      }

      try {
        resetAll(false);
        
        // Step 1: Venting in Phase 1
        await new Promise(r => setTimeout(r, 600));
        await sendUserMessage('もう就活やめたい…第一志望だったのに最終面接で落ちて、自分の全人格を否定されたみたいで涙が止まらない…');

        // Wait and user second response
        await new Promise(r => setTimeout(r, 2200));
        await sendUserMessage('あんなに何日も企業研究して準備したのに…何がダメだったのか分からなくて誰にも相談できないよ');

        // Move to Phase 2
        await new Promise(r => setTimeout(r, 2400));
        setPhase(2);

        // Triage inputs
        await new Promise(r => setTimeout(r, 1600));
        await sendUserMessage('第一志望群の最終面接だったんだ。でも実は、明日も明後日も別の企業の面接が入っててパニックになりそう');

        // Move to Phase 3
        await new Promise(r => setTimeout(r, 2400));
        setPhase(3);

        await new Promise(r => setTimeout(r, 1400));
        await sendUserMessage('今回の選考の敗因を人格否定じゃなく客観的に整理して、次の面接の武器を教えてほしい！');
      } finally {
        if (btn) {
          btn.innerHTML = originalHtml;
          btn.classList.remove('opacity-80', 'pointer-events-none');
        }
      }
    }

    /* ─── RESET ALL ─── */
    function resetAll(showFirstAi = true) {
      STATE.phase = 1;
      STATE.history = [];
      STATE.turnCountInPhase = 0;
      STATE.userTriageData = {
        desireLevel: null,
        stage: null,
        nextSchedule: null,
        bottleneck: null,
      };
      document.getElementById('chatScrollArea').innerHTML = '';
      setPhase(1, false);
      if (showFirstAi) {
        appendMessage(INITIAL_MESSAGES[1].role, INITIAL_MESSAGES[1].text);
      }
      updateQuickChips();
    }

    /* ─── MODAL CONTROLLER ─── */
    function toggleSettingsModal(show) {
      const modal = document.getElementById('settingsModal');
      if (show) {
        modal.classList.remove('hidden');
      } else {
        modal.classList.add('hidden');
      }
    }

    function escapeHtml(str) {
      return str.replace(/[&<>'"]/g, 
        tag => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          "'": '&#39;',
          '"': '&quot;'
        }[tag] || tag)
      );
    }
  