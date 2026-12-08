/* =========================================================
   FLASH WORKOUT — Core Application Controller (app.js)
   Lifelong Storage • Progressive Overload • Timer • UI
   ========================================================= */

(function () {
  const STORAGE_KEY = 'FLASH_WORKOUT_STATE_V2';
  const PHOTO_STORAGE_KEY = 'FLASH_WORKOUT_PHOTOS_V1';

  const DEFAULT_METRICS_PROFILE = {
    weight: '',
    height: '',
    age: '',
    gender: 'male',
    muscleKg: '',
    fatKg: '',
    fatPct: '',
    fatTarget: 'fitness',
    goal: 'maintain',
    activity: '1.55'
  };

  let state = null;
  let photos = { before: null, after: null };

  // UI Ephemeral State
  let currentTab = 'workout';
  let mannequinSide = 'front';
  let mannequinMode = 'target';
  let warmupOpen = false;
  let wakeLockSentinel = null;
  let activeSwapTarget = null;
  let lastSummaryDataUrl = null;
  let audioCtx = null;

  // Rest Timer State
  const TIMER_CIRCUMFERENCE = 2 * Math.PI * 26; // 163.36
  let timerTotal = 90;
  let timerRemaining = 90;
  let timerRunning = false;
  let timerInterval = null;

  // ===================== STORAGE & INIT =====================
  function createInitialState() {
    return {
      theme: 'flash',
      activeSeasonId: 1,
      activeWeek: 1,
      activeDayId: 'day-1',
      seasons: [
        {
          id: 1,
          name: 'الموسم 1',
          createdAt: new Date().toISOString(),
          plan: window.FLASH_DATA.getDefaultPlanClone()
        }
      ],
      drafts: {}, // key: `${seasonId}_${week}_${dayId}` -> { exercises: [...], warmupDone: {} }
      history: [], // completed workout sessions
      prs: {}, // key: exId -> { id, name, weight, reps, e1rm, date }
      metricsProfile: { ...DEFAULT_METRICS_PROFILE },
      metricsHistory: [],
      tapeHistory: [],
      plateInventory: [...window.FLASH_DATA.DEFAULT_PLATES]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.seasons) && parsed.seasons.length > 0) {
          state = Object.assign(createInitialState(), parsed);
          state.metricsProfile = Object.assign({}, DEFAULT_METRICS_PROFILE, parsed.metricsProfile || {});
          if (!Array.isArray(state.plateInventory) || !state.plateInventory.length) {
            state.plateInventory = [...window.FLASH_DATA.DEFAULT_PLATES];
          }
          return;
        }
      }
    } catch (err) {
      console.warn('State load fallback:', err);
    }
    state = createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast('تنبيه: مساحة التخزين ممتلئة، احفظ نسخة JSON احتياطية.');
    }
  }

  function loadPhotos() {
    try {
      const raw = localStorage.getItem(PHOTO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        photos = { before: parsed.before || null, after: parsed.after || null };
      }
    } catch (_) {}
  }

  function savePhotos() {
    try {
      localStorage.setItem(PHOTO_STORAGE_KEY, JSON.stringify(photos));
    } catch (_) {
      showToast('تعذر حفظ الصورة محلياً — جرّب صورة أصغر حجماً.');
    }
  }

  // ===================== HELPERS =====================
  function getActiveSeason() {
    return state.seasons.find((s) => s.id === state.activeSeasonId) || state.seasons[0];
  }

  function getActiveDay() {
    const season = getActiveSeason();
    return season.plan.find((d) => d.id === state.activeDayId) || season.plan[0];
  }

  function isDeloadWeek(weekNum) {
    return window.FLASH_DATA.DELOAD_WEEKS.includes(Number(weekNum));
  }

  function getDraftKey(seasonId = state.activeSeasonId, week = state.activeWeek, dayId = state.activeDayId) {
    return `${seasonId}_${week}_${dayId}`;
  }

  function parseRepRange(repStr) {
    const nums = String(repStr || '').match(/\d+/g);
    if (!nums || !nums.length) return { min: 8, max: 12 };
    if (nums.length === 1) return { min: Number(nums[0]), max: Number(nums[0]) };
    return { min: Number(nums[0]), max: Number(nums[1]) };
  }

  function calcE1RM(weight, reps) {
    return window.FLASH_EXPORT ? window.FLASH_EXPORT.calcE1RM(weight, reps) : 0;
  }

  function formatShortDate(iso) {
    const d = new Date(iso || Date.now());
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  function playTone(freq = 880, duration = 0.12, type = 'sine', vol = 0.14) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function showToast(msg, isPR = false) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast${isPR ? ' pr-toast' : ''}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  // ===================== THEME & WAKELOCK =====================
  function applyTheme(theme) {
    state.theme = theme === 'electric' ? 'electric' : 'flash';
    document.documentElement.setAttribute('data-theme', state.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'electric' ? '#060912' : '#090B10');
    }
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) btn.classList.toggle('active', state.theme === 'electric');
    saveState();
  }

  async function toggleWakeLock() {
    const btn = document.getElementById('btn-wakelock');
    if (!('wakeLock' in navigator)) {
      showToast('متصفحك لا يدعم إبقاء الشاشة شغالة تلقائياً.');
      return;
    }
    try {
      if (wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
        if (btn) btn.classList.remove('active');
        showToast('تم إيقاف قفل إبقاء الشاشة.');
      } else {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        if (btn) btn.classList.add('active');
        showToast('☀️ الشاشة ستبقى شغالة طوال التمرين.');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
          if (btn) btn.classList.remove('active');
        });
      }
    } catch (_) {
      showToast('تعذر تفعيل إبقاء الشاشة حالياً.');
    }
  }

  // ===================== NAVIGATION =====================
  function switchTab(tabName) {
    currentTab = tabName;
    const tabs = ['workout', 'analytics', 'metrics', 'tools'];
    const idx = Math.max(0, tabs.indexOf(tabName));

    document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
    const targetView = document.getElementById(`view-${tabName}`);
    if (targetView) targetView.classList.add('active');

    document.querySelectorAll('#bottom-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    const indicator = document.getElementById('nav-glow-indicator');
    if (indicator) {
      indicator.style.transform = `translateX(${-idx * 100}%)`;
    }

    if (tabName === 'analytics') renderAnalytics();
    if (tabName === 'metrics') renderMetricsTab();
    if (tabName === 'tools') renderToolsTab();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ===================== DRAFT & PROGRESSIVE OVERLOAD =====================
  function getLastExerciseLog(exId, exName) {
    for (let i = state.history.length - 1; i >= 0; i--) {
      const session = state.history[i];
      const found = (session.exercises || []).find(
        (e) => (exId && e.id === exId) || (exName && e.name === exName)
      );
      if (found && found.sets && found.sets.some((s) => parseFloat(s.weight) > 0 || parseFloat(s.reps) > 0)) {
        return { sessionDate: session.date, week: session.week, exercise: found };
      }
    }
    return null;
  }

  function buildOverloadHint(ex, lastLog, deload) {
    if (deload) {
      return '🛡️ أسبوع ديلود: خفّض الجولات للنصف وحافظ على شدة مريحة (RPE 6–7) للاستشفاء.';
    }
    if (!lastLog) {
      return '⚡ أول تسجيل لهذا التمرين — اختر وزناً مناسباً لنطاق العدات مع شدة RPE 8.';
    }
    const sets = (lastLog.exercise.sets || []).filter((s) => parseFloat(s.reps) > 0);
    if (!sets.length) return '';

    const range = parseRepRange(ex.reps);
    const maxWeight = Math.max(...sets.map((s) => parseFloat(
      
