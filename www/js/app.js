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
    const maxWeight = Math.max(...sets.map((s) => parseFloat(s.weight) || 0));
    const allHitTop = sets.every((s) => (parseFloat(s.reps) || 0) >= range.max);
    const avgRpe = sets.reduce((acc, s) => acc + (parseFloat(s.rpe) || 8), 0) / sets.length;

    if (allHitTop && maxWeight > 0 && avgRpe <= 9) {
      return `🔥 أتممت الحد الأعلى (${range.max} عدة) بوزن ${maxWeight} كجم! جرّب اليوم زيادة 1.25–2.5 كجم.`;
    }
    const bestReps = Math.max(...sets.map((s) => parseFloat(s.reps) || 0));
    return `📈 آخر مرة: ${maxWeight} كجم × ${bestReps} عدة — حاول اليوم زيادة عدة واحدة أو تثبيت الأداء.`;
  }

  function ensureDraftForDay(day) {
    const key = getDraftKey();
    const deload = isDeloadWeek(state.activeWeek);

    if (!state.drafts[key]) {
      state.drafts[key] = {
        warmupDone: {},
        exercises: day.exercises.map((ex) => {
          const targetSets = deload ? Math.max(1, Math.ceil((ex.sets || 3) / 2)) : (ex.sets || 3);
          const lastLog = getLastExerciseLog(ex.id, ex.name);
          const sets = [];
          for (let i = 0; i < targetSets; i++) {
            const prevSet = lastLog && lastLog.exercise.sets && lastLog.exercise.sets[i];
            sets.push({
              weight: prevSet && prevSet.weight ? String(prevSet.weight) : '',
              reps: prevSet && prevSet.reps ? String(prevSet.reps) : '',
              rpe: deload ? '7' : '8',
              done: false
            });
          }
          return {
            id: ex.id,
            name: ex.name,
            reps: ex.reps,
            rest: ex.rest || 90,
            tool: ex.tool || 'دمبل',
            muscle: ex.muscle || 'chest',
            secondary: ex.secondary || [],
            cue: ex.cue || '',
            note: '',
            sets
          };
        })
      };
      saveState();
    }
    return state.drafts[key];
  }

  function isDayCompletedInCurrentWeek(dayId) {
    return state.history.some(
      (h) => h.seasonId === state.activeSeasonId && h.week === state.activeWeek && h.dayId === dayId
    );
  }

  // ===================== WORKOUT RENDERING =====================
  function renderWorkoutTab() {
    const season = getActiveSeason();
    const day = getActiveDay();
    const deload = isDeloadWeek(state.activeWeek);

    // Header badge
    const badge = document.getElementById('header-season-badge');
    if (badge) {
      badge.textContent = `${season.name} • الأسبوع ${state.activeWeek}${deload ? ' (ديلود)' : ''}`;
    }

    // Season select
    const seasonSelect = document.getElementById('season-select');
    if (seasonSelect) {
      seasonSelect.innerHTML = state.seasons
        .map((s) => `<option value="${s.id}" ${s.id === state.activeSeasonId ? 'selected' : ''}>${s.name}</option>`)
        .join('');
    }

    // Week strip (1..12)
    const weekStrip = document.getElementById('week-strip');
    if (weekStrip) {
      let html = '';
      for (let w = 1; w <= 12; w++) {
        const isDel = isDeloadWeek(w);
        html += `
          <button class="week-pill ${w === state.activeWeek ? 'active' : ''} ${isDel ? 'deload' : ''}" data-week="${w}" type="button">
            أ${w}
            <span class="w-tag">${isDel ? 'ديلود' : 'بناء'}</span>
          </button>
        `;
      }
      weekStrip.innerHTML = html;
    }

    // Deload banner
    const deloadBanner = document.getElementById('deload-banner');
    if (deloadBanner) deloadBanner.classList.toggle('hidden', !deload);

    // Day strip
    const dayStrip = document.getElementById('day-strip');
    if (dayStrip) {
      dayStrip.innerHTML = season.plan
        .map((d) => {
          const completed = !d.isRest && isDayCompletedInCurrentWeek(d.id);
          return `
            <button class="day-btn ${d.id === day.id ? 'active' : ''} ${d.isRest ? 'rest' : ''} ${completed ? 'completed' : ''}" data-day="${d.id}" type="button">
              <span class="d-short">${d.dayName}</span>
              <span class="d-type">${d.shortType}</span>
            </button>
          `;
        })
        .join('');
    }

    // Day titles
    const titleEl = document.getElementById('day-main-title');
    const subEl = document.getElementById('day-sub-focus');
    if (titleEl) titleEl.textContent = `${day.dayName} — ${day.title}`;
    if (subEl) subEl.textContent = day.subtitle;

    // Mannequin
    renderMannequinSection(day);

    // Rest day vs Training day
    const restCard = document.getElementById('rest-day-card');
    const exContainer = document.getElementById('exercises-container');
    const chargeCard = document.getElementById('workout-charge-card');
    const footerActions = document.getElementById('workout-footer-actions');

    renderWarmupSection(day);

    if (day.isRest) {
      if (restCard) restCard.classList.remove('hidden');
      if (exContainer) exContainer.innerHTML = '';
      if (chargeCard) chargeCard.classList.add('hidden');
      if (footerActions) footerActions.classList.add('hidden');
      return;
    }

    if (restCard) restCard.classList.add('hidden');
    if (chargeCard) chargeCard.classList.remove('hidden');
    if (footerActions) footerActions.classList.remove('hidden');

    const draft = ensureDraftForDay(day);
    renderExercisesList(draft, deload);
    updateChargeProgress(draft);
  }

  function renderMannequinSection(day) {
    const stageEl = document.getElementById('mannequin-stage');
    const legendEl = document.getElementById('mannequin-legend');
    const modeBtn = document.getElementById('btn-mannequin-mode');

    if (modeBtn) {
      modeBtn.dataset.mode = mannequinMode;
      modeBtn.classList.toggle('active', mannequinMode === 'recovery');
      modeBtn.textContent = mannequinMode === 'recovery' ? '🩹 الاستشفاء' : '⚡ عضلات اليوم';
    }

    const recoveryMap = window.FLASH_MANNEQUIN.computeRecoveryMap(state.history);
    const draft = !day.isRest ? state.drafts[getDraftKey()] : null;

    const primarySet = new Set(day.primaryMuscles || []);
    const secondarySet = new Set(day.secondaryMuscles || []);
    if (draft && draft.exercises) {
      draft.exercises.forEach((ex) => {
        if (ex.muscle) primarySet.add(ex.muscle);
        (ex.secondary || []).forEach((s) => {
          if (!primarySet.has(s)) secondarySet.add(s);
        });
      });
    }

    window.FLASH_MANNEQUIN.render(stageEl, legendEl, {
      side: mannequinSide,
      mode: mannequinMode,
      primary: Array.from(primarySet),
      secondary: Array.from(secondarySet),
      recoveryMap,
      onMuscleClick: (_key, label, statusText) => {
        showToast(`${label}: ${statusText}`);
      }
    });
  }

  function renderWarmupSection(day) {
    const warmup = window.FLASH_DATA.getWarmup(day.warmupKey);
    const sumEl = document.getElementById('warmup-summary-text');
    const listEl = document.getElementById('warmup-list');
    const bodyEl = document.getElementById('warmup-body');
    const chevEl = document.getElementById('warmup-chevron');

    if (sumEl) sumEl.textContent = warmup.summary;
    if (bodyEl) bodyEl.classList.toggle('hidden', !warmupOpen);
    if (chevEl) chevEl.classList.toggle('open', warmupOpen);

    const draft = !day.isRest ? ensureDraftForDay(day) : { warmupDone: {} };
    if (listEl) {
      listEl.innerHTML = warmup.steps
        .map((step, idx) => {
          const checked = !!(draft.warmupDone && draft.warmupDone[idx]);
          return `
            <label class="warmup-step ${checked ? 'done' : ''}">
              <input type="checkbox" data-warmup-idx="${idx}" ${checked ? 'checked' : ''} />
              <span>${step}</span>
            </label>
          `;
        })
        .join('');
    }
  }

  function renderExercisesList(draft, deload) {
    const container = document.getElementById('exercises-container');
    if (!container) return;

    if (!draft.exercises.length) {
      container.innerHTML = `<div class="card empty-state">لا توجد تمارين في هذا اليوم. اضغط «+ إضافة تمرين» لبناء جدولك.</div>`;
      return;
    }

    container.innerHTML = draft.exercises
      .map((ex, exIdx) => {
        const lastLog = getLastExerciseLog(ex.id, ex.name);
        const hint = buildOverloadHint(ex, lastLog, deload);
        const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
        const muscleName = window.FLASH_DATA.getMuscleLabel(ex.muscle);

        const setsHtml = ex.sets
          .map((set, setIdx) => {
            const prevSet = lastLog && lastLog.exercise.sets && lastLog.exercise.sets[setIdx];
            const prevWeightTxt = prevSet && prevSet.weight ? `سابق: ${prevSet.weight}` : 'كجم';
            const prevRepsTxt = prevSet && prevSet.reps ? `سابق: ${prevSet.reps}` : ex.reps;
            return `
              <div class="set-row ${set.done ? 'done' : ''}" data-ex-idx="${exIdx}" data-set-idx="${setIdx}">
                <span class="set-num">${setIdx + 1}</span>
                <div>
                  <input type="number" step="0.5" min="0" class="set-input" data-field="weight" value="${set.weight}" placeholder="0" />
                  <span class="set-prev-hint">${prevWeightTxt}</span>
                </div>
                <div>
                  <input type="number" step="1" min="0" class="set-input" data-field="reps" value="${set.reps}" placeholder="0" />
                  <span class="set-prev-hint">${prevRepsTxt}</span>
                </div>
                <select class="flash-select rpe-select" data-field="rpe" aria-label="RPE">
                  ${[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]
                    .map((v) => `<option value="${v}" ${String(set.rpe) === String(v) ? 'selected' : ''}>${v}</option>`)
                    .join('')}
                </select>
                <button class="set-check-btn ${set.done ? 'checked' : ''}" data-action="toggle-set" type="button" aria-label="إتمام الجولة">
                  ${set.done ? '✓' : '○'}
                </button>
              </div>
            `;
          })
          .join('');

        return `
          <article class="ex-card ${allDone ? 'all-done' : ''}" data-ex-idx="${exIdx}">
            <div class="ex-card-head">
              <div>
                <h3 class="ex-name">${ex.name}</h3>
                <div class="ex-meta">
                  <span class="ex-tag accent">${muscleName}</span>
                  <span class="ex-tag">🎯 ${ex.reps}</span>
                  <span class="ex-tag">🛠️ ${ex.tool}</span>
                  <span class="ex-tag">⏱ ${ex.rest || 90}ث</span>
                </div>
              </div>
              <div class="ex-actions">
                <button class="ex-act-btn" data-action="swap-ex" data-ex-idx="${exIdx}" title="تبديل سريع لليوم" type="button">🔄</button>
                <button class="ex-act-btn" data-action="edit-ex" data-ex-idx="${exIdx}" title="تعديل التمرين" type="button">✏️</button>
                <button class="ex-act-btn" data-action="del-ex" data-ex-idx="${exIdx}" title="حذف التمرين" type="button">🗑️</button>
              </div>
            </div>

            ${ex.cue ? `<p class="ex-cue">💡 ${ex.cue}</p>` : ''}
            ${hint ? `<div class="ex-overload-hint">${hint}</div>` : ''}

            <div class="sets-header">
              <span>#</span>
              <span>الوزن (كجم)</span>
              <span>العدات</span>
              <span data-action="open-rpe" style="cursor:pointer;text-decoration:underline;">RPE ⓘ</span>
              <span>تم</span>
            </div>

            <div class="sets-list">${setsHtml}</div>

            <div class="ex-footer-row">
              <input type="text" class="ex-note-input" data-action="ex-note" data-ex-idx="${exIdx}" value="${(ex.note || '').replace(/"/g, '&quot;')}" placeholder="ملاحظة سريعة لهذا التمرين..." />
              <button class="btn-outline-sm" data-action="add-set" data-ex-idx="${exIdx}" type="button">+ جولة</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function updateChargeProgress(draft) {
    let total = 0;
    let done = 0;
    (draft.exercises || []).forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        total++;
        if (s.done) done++;
      });
    });
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const textEl = document.getElementById('workout-progress-text');
    const fillEl = document.getElementById('workout-progress-fill');
    if (textEl) textEl.textContent = `${pct}% (${done}/${total})`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  // ===================== FINISH WORKOUT & PRs =====================
  function finishWorkoutSession() {
    const season = getActiveSeason();
    const day = getActiveDay();
    if (day.isRest) return;

    const draft = ensureDraftForDay(day);
    let completedSets = 0;
    let totalVolume = 0;
    let newPRs = 0;
    let topLift = { score: 0, text: '' };

    const sessionExercises = [];

    draft.exercises.forEach((ex) => {
      const loggedSets = ex.sets.filter((s) => s.done || (parseFloat(s.weight) > 0 && parseFloat(s.reps) > 0));
      if (!loggedSets.length) return;

      let bestSetE1RM = 0;
      let bestSetWeight = 0;
      let bestSetReps = 0;

      loggedSets.forEach((s) => {
        const w = parseFloat(s.weight) || 0;
        const r = parseFloat(s.reps) || 0;
        if (s.done) completedSets++;
        totalVolume += w * r;

        const e1rm = calcE1RM(w, r);
        if (e1rm > bestSetE1RM) {
          bestSetE1RM = e1rm;
          bestSetWeight = w;
          bestSetReps = r;
        }
        if (w * r > topLift.score && w > 0) {
          topLift = { score: w * r, text: `${ex.name}: ${w} كجم × ${r}` };
        }
      });

      // Check PR
      if (bestSetE1RM > 0) {
        const prevPR = state.prs[ex.id];
        if (!prevPR || bestSetE1RM > prevPR.e1rm) {
          state.prs[ex.id] = {
            id: ex.id,
            name: ex.name,
            weight: bestSetWeight,
            reps: bestSetReps,
            e1rm: bestSetE1RM,
            date: new Date().toISOString()
          };
          newPRs++;
        }
      }

      sessionExercises.push({
        id: ex.id,
        name: ex.name,
        muscle: ex.muscle,
        note: ex.note || '',
        sets: loggedSets.map((s) => ({
          weight: parseFloat(s.weight) || 0,
          reps: parseFloat(s.reps) || 0,
          rpe: parseFloat(s.rpe) || 8,
          done: !!s.done
        }))
      });
    });

    if (!sessionExercises.length) {
      showToast('سجّل جولة واحدة على الأقل قبل إنهاء الحصة!');
      return;
    }

    const sessionRecord = {
      id: `sess_${Date.now()}`,
      date: new Date().toISOString(),
      seasonId: season.id,
      seasonName: season.name,
      week: state.activeWeek,
      dayId: day.id,
      dayName: day.dayName,
      dayTitle: day.title,
      primaryMuscles: day.primaryMuscles || [],
      completedSets,
      totalVolume: Math.round(totalVolume),
      exerciseCount: sessionExercises.length,
      newPRs,
      exercises: sessionExercises
    };

    state.history.push(sessionRecord);
    saveState();

    playTone(587, 0.12, 'triangle', 0.16);
    setTimeout(() => playTone(880, 0.22, 'triangle', 0.18), 130);
    vibrate([60, 40, 120]);

    if (newPRs > 0) {
      showToast(`🏆 كفو! سجلت ${newPRs} رقم قياسي جديد اليوم!`, true);
    } else {
      showToast('⚡ تم حفظ حصة اليوم بنجاح في سجلك مدى الحياة!');
    }

    openSummaryModal(sessionRecord, topLift.text);
    renderWorkoutTab();
  }

  async function openSummaryModal(session, topLiftText) {
    const previewEl = document.getElementById('summary-stats-preview');
    if (previewEl) {
      previewEl.innerHTML = `
        <h4 style="font-size:1.1rem; color:var(--accent-2); margin-bottom:6px;">${session.dayTitle}</h4>
        <p style="font-size:0.78rem; color:var(--text-dim); margin-bottom:12px;">${session.seasonName} • الأسبوع ${session.week} • ${formatShortDate(session.date)}</p>
        <div class="kpi-grid">
          <div class="kpi-box"><span class="kpi-label">إجمالي الأوزان</span><strong class="kpi-val">${session.totalVolume.toLocaleString('en-US')} كجم</strong></div>
          <div class="kpi-box"><span class="kpi-label">الجولات</span><strong class="kpi-val">${session.completedSets}</strong></div>
          <div class="kpi-box"><span class="kpi-label">التمارين</span><strong class="kpi-val">${session.exerciseCount}</strong></div>
          <div class="kpi-box"><span class="kpi-label">أرقام قياسية</span><strong class="kpi-val">${session.newPRs} PR</strong></div>
        </div>
        ${topLiftText ? `<p style="margin-top:12px; font-size:0.82rem; font-weight:800; color:var(--text-main);">⚡ أقوى أداء: ${topLiftText}</p>` : ''}
      `;
    }

    openModal('modal-summary');

    lastSummaryDataUrl = await window.FLASH_CHARTS.renderSummaryCard('summary-share-canvas', {
      dayTitle: session.dayTitle,
      seasonLabel: session.seasonName,
      week: session.week,
      dateLabel: formatShortDate(session.date),
      totalVolume: session.totalVolume,
      completedSets: session.completedSets,
      exerciseCount: session.exerciseCount,
      newPRs: session.newPRs,
      topLiftText
    });
  }

  // ===================== EXERCISE EDITOR & QUICK SWAP =====================
  function openExerciseEditor(exIdx = null) {
    const day = getActiveDay();
    const titleEl = document.getElementById('editor-modal-title');
    const idEl = document.getElementById('ed-ex-id');
    const nameEl = document.getElementById('ed-ex-name');
    const setsEl = document.getElementById('ed-ex-sets');
    const repsEl = document.getElementById('ed-ex-reps');
    const restEl = document.getElementById('ed-ex-rest');
    const toolEl = document.getElementById('ed-ex-tool');
    const muscleEl = document.getElementById('ed-ex-muscle');
    const cueEl = document.getElementById('ed-ex-cue');

    if (exIdx !== null && exIdx >= 0) {
      const draft = ensureDraftForDay(day);
      const ex = draft.exercises[exIdx];
      if (!ex) return;
      titleEl.textContent = 'تعديل التمرين';
      idEl.value = String(exIdx);
      nameEl.value = ex.name || '';
      setsEl.value = ex.sets ? ex.sets.length : 3;
      repsEl.value = ex.reps || '8-12';
      restEl.value = ex.rest || 90;
      toolEl.value = ex.tool || 'دمبل + بنش';
      muscleEl.value = ex.muscle || 'chest';
      cueEl.value = ex.cue || '';
    } else {
      titleEl.textContent = 'إضافة تمرين جديد';
      idEl.value = '';
      nameEl.value = '';
      setsEl.value = 3;
      repsEl.value = '8-12';
      restEl.value = 90;
      toolEl.value = 'دمبل + بنش';
      muscleEl.value = (day.primaryMuscles && day.primaryMuscles[0]) || 'chest';
      cueEl.value = '';
    }

    openModal('modal-exercise-editor');
  }

  function saveExerciseFromEditor() {
    const day = getActiveDay();
    const draft = ensureDraftForDay(day);
    const idxStr = document.getElementById('ed-ex-id').value;
    const name = document.getElementById('ed-ex-name').value.trim();
    const setsCount = Math.max(1, Math.min(10, parseInt(document.getElementById('ed-ex-sets').value, 10) || 3));
    const reps = document.getElementById('ed-ex-reps').value.trim() || '8-12';
    const rest = parseInt(document.getElementById('ed-ex-rest').value, 10) || 90;
    const tool = document.getElementById('ed-ex-tool').value;
    const muscle = document.getElementById('ed-ex-muscle').value;
    const cue = document.getElementById('ed-ex-cue').value.trim();

    if (!name) {
      showToast('اكتب اسم التمرين أولاً.');
      return;
    }

    if (idxStr !== '') {
      const idx = parseInt(idxStr, 10);
      const ex = draft.exercises[idx];
      if (ex) {
        ex.name = name;
        ex.reps = reps;
        ex.rest = rest;
        ex.tool = tool;
        ex.muscle = muscle;
        ex.cue = cue;
        while (ex.sets.length < setsCount) {
          ex.sets.push({ weight: '', reps: '', rpe: '8', done: false });
        }
        if (ex.sets.length > setsCount) {
          ex.sets.length = setsCount;
        }
        // Sync plan template if matched
        const planEx = day.exercises.find((p) => p.id === ex.id);
        if (planEx) {
          Object.assign(planEx, { name, sets: setsCount, reps, rest, tool, muscle, cue });
        }
      }
      showToast('تم تحديث التمرين بنجاح.');
    } else {
      const newId = `custom_${Date.now()}`;
      const newPlanEx = { id: newId, name, sets: setsCount, reps, rest, tool, muscle, secondary: [], cue };
      day.exercises.push(newPlanEx);
      draft.exercises.push({
        ...newPlanEx,
        note: '',
        sets: Array.from({ length: setsCount }, () => ({ weight: '', reps: '', rpe: '8', done: false }))
      });
      showToast('تمت إضافة التمرين لجدول اليوم!');
    }

    saveState();
    closeModals();
    renderWorkoutTab();
  }

  function openQuickSwapModal(exIdx) {
    const day = getActiveDay();
    const draft = ensureDraftForDay(day);
    const ex = draft.exercises[exIdx];
    if (!ex) return;

    activeSwapTarget = exIdx;
    const swaps = window.FLASH_DATA.getSwapsForMuscle(ex.muscle, ex.name);
    const listEl = document.getElementById('swap-options-list');

    if (!swaps.length) {
      listEl.innerHTML = `<div class="empty-state">لا توجد بدائل جاهزة لهذه العضلة حالياً؛ يمكنك تعديل التمرين مباشرة من أيقونة القلم ✏️.</div>`;
    } else {
      listEl.innerHTML = swaps
        .map(
          (sw, i) => `
            <button class="swap-opt-btn" data-swap-idx="${i}" type="button">
              <div>
                <div>${sw.name}</div>
                <small style="color:var(--text-dim);font-weight:600">${sw.tool} • 🎯 ${sw.reps}</small>
              </div>
              <span style="color:var(--accent-2)">اختيار ➔</span>
            </button>
          `
        )
        .join('');

      listEl.querySelectorAll('.swap-opt-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = swaps[parseInt(btn.dataset.swapIdx, 10)];
          if (!chosen) return;
          ex.name = chosen.name;
          ex.tool = chosen.tool;
          ex.reps = chosen.reps;
          ex.rest = chosen.rest || ex.rest;
          ex.cue = chosen.cue || ex.cue;
          saveState();
          closeModals();
          renderWorkoutTab();
          showToast(`🔄 تم تبديل التمرين لحصة اليوم إلى: ${chosen.name}`);
        });
      });
    }

    openModal('modal-quick-swap');
  }

  // ===================== REST TIMER =====================
  function formatTimer(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function updateTimerUI() {
    const disp = document.getElementById('timer-display');
    const mini = document.getElementById('header-timer-mini');
    const ring = document.getElementById('timer-ring-progress');
    const toggleBtn = document.getElementById('btn-timer-toggle');

    const text = formatTimer(timerRemaining);
    if (disp) disp.textContent = text;
    if (mini) mini.textContent = timerRunning || timerRemaining < timerTotal ? text : '';
    if (toggleBtn) toggleBtn.textContent = timerRunning ? 'إيقاف' : 'تشغيل';

    if (ring) {
      const ratio = timerTotal > 0 ? timerRemaining / timerTotal : 0;
      ring.style.strokeDashoffset = (TIMER_CIRCUMFERENCE * (1 - ratio)).toFixed(1);
    }
  }

  function startRestTimer(seconds = 90) {
    const bar = document.getElementById('rest-timer-bar');
    if (bar) bar.classList.remove('hidden');

    clearInterval(timerInterval);
    timerTotal = Math.max(10, Number(seconds) || 90);
    timerRemaining = timerTotal;
    timerRunning = true;
    updateTimerUI();

    timerInterval = setInterval(() => {
      if (!timerRunning) return;
      timerRemaining--;
      updateTimerUI();

      if (timerRemaining <= 3 && timerRemaining > 0) {
        playTone(660, 0.08, 'sine', 0.1);
      }

      if (timerRemaining <= 0) {
        clearInterval(timerInterval);
        timerRunning = false;
        updateTimerUI();
        playTone(980, 0.28, 'triangle', 0.22);
        setTimeout(() => playTone(1180, 0.32, 'triangle', 0.22), 200);
        vibrate([120, 80, 180]);
        showToast('⚡ انتهت الراحة — انطلق للجولة التالية!');
      }
    }, 1000);
  }

  function toggleTimerPause() {
    if (timerRemaining <= 0) {
      startRestTimer(timerTotal);
      return;
    }
    timerRunning = !timerRunning;
    updateTimerUI();
  }

  function adjustTimer(delta) {
    timerRemaining = Math.max(5, timerRemaining + delta);
    if (timerRemaining > timerTotal) timerTotal = timerRemaining;
    updateTimerUI();
  }

  function closeRestTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerRemaining = timerTotal;
    const bar = document.getElementById('rest-timer-bar');
    if (bar) bar.classList.add('hidden');
    const mini = document.getElementById('header-timer-mini');
    if (mini) mini.textContent = '';
  }

  // ===================== ANALYTICS TAB =====================
  function filterHistoryByPeriod(period) {
    if (period === 'all') return state.history;
    const now = Date.now();
    const daysMap = { week: 7, month: 30, '3months': 90, year: 365 };
    const cutoff = now - (daysMap[period] || 90) * 24 * 60 * 60 * 1000;
    return state.history.filter((s) => new Date(s.date).getTime() >= cutoff);
  }

  function computeStreakWeeks() {
    if (!state.history.length) return 0;
    const weekSet = new Set();
    state.history.forEach((s) => {
      const d = new Date(s.date);
      const startOfYear = new Date(d.getFullYear(), 0, 1);
      const weekIdx = Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
      weekSet.add(`${d.getFullYear()}-W${weekIdx}`);
    });
    return weekSet.size;
  }

  function renderAnalytics() {
    const periodEl = document.getElementById('analytics-period-filter');
    const period = (periodEl && periodEl.value) || '3months';
    const filtered = filterHistoryByPeriod(period);

    const totalSessions = filtered.length;
    const totalVolume = filtered.reduce((acc, s) => acc + (s.totalVolume || 0), 0);
    const streakWeeks = computeStreakWeeks();
    const totalPRs = Object.keys(state.prs || {}).length;

    const kpiS = document.getElementById('kpi-sessions');
    const kpiSt = document.getElementById('kpi-streak');
    const kpiV = document.getElementById('kpi-volume');
    const kpiP = document.getElementById('kpi-prs');

    if (kpiS) kpiS.textContent = String(totalSessions);
    if (kpiSt) kpiSt.textContent = `${streakWeeks} أسبوع`;
    if (kpiV) kpiV.textContent = `${Math.round(totalVolume).toLocaleString('en-US')} كجم`;
    if (kpiP) kpiP.textContent = `${totalPRs} PR`;

    // Populate exercise selector
    const exSelect = document.getElementById('analytics-exercise-select');
    const metricSelect = document.getElementById('analytics-metric-select');
    const exMap = new Map();

    // Include plan exercises + logged exercises
    getActiveSeason().plan.forEach((d) => {
      (d.exercises || []).forEach((ex) => exMap.set(ex.name, ex.name));
    });
    state.history.forEach((s) => {
      (s.exercises || []).forEach((ex) => exMap.set(ex.name, ex.name));
    });

    if (exSelect) {
      const prevVal = exSelect.value;
      const names = Array.from(exMap.keys());
      exSelect.innerHTML = names
        .map((name) => `<option value="${name.replace(/"/g, '&quot;')}">${name}</option>`)
        .join('');
      if (prevVal && names.includes(prevVal)) {
        exSelect.value = prevVal;
      }
    }

    renderSelectedProgressChart(filtered);

    // Badges (based on lifelong totals)
    const lifelongStats = {
      totalSessions: state.history.length,
      totalVolume: state.history.reduce((a, s) => a + (s.totalVolume || 0), 0),
      totalPRs,
      streakWeeks
    };
    const badgesEl = document.getElementById('badges-container');
    if (badgesEl) {
      badgesEl.innerHTML = window.FLASH_DATA.FLASH_BADGES.map((b) => {
        const unlocked = b.check(lifelongStats);
        return `
          <div class="badge-card ${unlocked ? 'unlocked' : ''}" title="${b.desc}">
            <span class="badge-icon">${b.icon}</span>
            <span class="badge-name">${b.name}</span>
          </div>
        `;
      }).join('');
    }

    // PRs List
    const prsEl = document.getElementById('prs-container');
    if (prsEl) {
      const prList = Object.values(state.prs || {}).sort((a, b) => b.e1rm - a.e1rm);
      if (!prList.length) {
        prsEl.innerHTML = `<div class="empty-state">أنهِ أول حصة لتسجيل أرقامك القياسية تلقائياً 🏆</div>`;
      } else {
        prsEl.innerHTML = prList
          .slice(0, 12)
          .map(
            (pr) => `
              <div class="pr-row">
                <div>
                  <strong>${pr.name}</strong>
                  <div style="font-size:0.7rem;color:var(--text-muted)">${formatShortDate(pr.date)} • 1RM: ${pr.e1rm} كجم</div>
                </div>
                <span class="pr-weight">${pr.weight} كجم × ${pr.reps}</span>
              </div>
            `
          )
          .join('');
      }
    }

    // History List
    const histEl = document.getElementById('history-container');
    if (histEl) {
      if (!filtered.length) {
        histEl.innerHTML = `<div class="empty-state">لا توجد حصص مكتملة في هذه الفترة بعد.</div>`;
      } else {
        histEl.innerHTML = [...filtered]
          .reverse()
          .slice(0, 30)
          .map(
            (s) => `
              <div class="history-item">
                <div>
                  <strong>${s.dayTitle}</strong>
                  <div style="font-size:0.72rem;color:var(--text-dim)">${formatShortDate(s.date)} • ${s.seasonName} • أ${s.week}</div>
                </div>
                <div style="text-align:left">
                  <strong style="color:var(--accent-2)">${(s.totalVolume || 0).toLocaleString('en-US')} كجم</strong>
                  <div style="font-size:0.7rem;color:var(--text-muted)">${s.completedSets} جولة ${s.newPRs ? `• 🏆 ${s.newPRs}` : ''}</div>
                </div>
              </div>
            `
          )
          .join('');
      }
    }
  }

  function renderSelectedProgressChart(filteredSessions) {
    const exSelect = document.getElementById('analytics-exercise-select');
    const metricSelect = document.getElementById('analytics-metric-select');
    const selectedName = exSelect ? exSelect.value : '';
    const metricType = metricSelect ? metricSelect.value : 'maxWeight';
    const sessions = filteredSessions || filterHistoryByPeriod(
      (document.getElementById('analytics-period-filter') || {}).value || '3months'
    );

    const points = [];
    sessions.forEach((s) => {
      const ex = (s.exercises || []).find((e) => e.name === selectedName);
      if (!ex || !ex.sets || !ex.sets.length) return;

      let val = 0;
      if (metricType === 'maxWeight') {
        val = Math.max(...ex.sets.map((st) => parseFloat(st.weight) || 0));
      } else if (metricType === 'e1rm') {
        val = Math.max(...ex.sets.map((st) => calcE1RM(st.weight, st.reps)));
      } else {
        val = ex.sets.reduce((acc, st) => acc + (parseFloat(st.weight) || 0) * (parseFloat(st.reps) || 0), 0);
      }

      if (val > 0) {
        const d = new Date(s.date);
        points.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, value: Math.round(val * 10) / 10 });
      }
    });

    window.FLASH_CHARTS.renderProgressChart('progress-chart', points, metricType);
  }

  // ===================== METRICS & INBODY TAB =====================
  function fillMetricsForm() {
    const p = state.metricsProfile || DEFAULT_METRICS_PROFILE;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null) el.value = val;
    };
    setVal('m-weight', p.weight);
    setVal('m-height', p.height);
    setVal('m-age', p.age);
    setVal('m-gender', p.gender || 'male');
    setVal('m-muscle-kg', p.muscleKg);
    setVal('m-fat-kg', p.fatKg);
    setVal('m-fat-pct', p.fatPct);
    setVal('m-fat-target', p.fatTarget || 'fitness');
    setVal('m-goal', p.goal || 'maintain');
    setVal('m-activity', p.activity || '1.55');
  }

  function readMetricsForm() {
    const val = (id) => (document.getElementById(id) ? document.getElementById(id).value : '');
    return {
      weight: val('m-weight'),
      height: val('m-height'),
      age: val('m-age'),
      gender: val('m-gender'),
      muscleKg: val('m-muscle-kg'),
      fatKg: val('m-fat-kg'),
      fatPct: val('m-fat-pct'),
      fatTarget: val('m-fat-target'),
      goal: val('m-goal'),
      activity: val('m-activity')
    };
  }

  function renderMetricsTab() {
    fillMetricsForm();
    const latest = state.metricsHistory.length
      ? state.metricsHistory[state.metricsHistory.length - 1]
      : window.FLASH_METRICS.analyze(state.metricsProfile);

    window.FLASH_METRICS.renderAll(latest);
    window.FLASH_CHARTS.renderMetricsChart('metrics-trend-chart', state.metricsHistory);
    renderTapeHistory();
    renderBeforeAfter();
  }

  function handleSaveMetrics() {
    const raw = readMetricsForm();
    const analysis = window.FLASH_METRICS.analyze(raw);
    if (!analysis) {
      showToast('أدخل الوزن والطول بشكل صحيح أولاً.');
      return;
    }

    state.metricsProfile = { ...raw };
    state.metricsHistory.push({
      date: new Date().toISOString(),
      ...analysis
    });
    saveState();

    window.FLASH_METRICS.renderAll(analysis);
    window.FLASH_CHARTS.renderMetricsChart('metrics-trend-chart', state.metricsHistory);
    showToast('⚖️ تم تحليل وحفظ قياس الجسم في سجلك!');
  }

  function handleSaveTape() {
    const getNum = (id) => {
      const v = parseFloat((document.getElementById(id) || {}).value);
      return Number.isFinite(v) && v > 0 ? v : null;
    };
    const entry = {
      date: new Date().toISOString(),
      shoulders: getNum('t-shoulders'),
      chest: getNum('t-chest'),
      arm: getNum('t-arm'),
      waist: getNum('t-waist'),
      thigh: getNum('t-thigh')
    };

    if (!entry.shoulders && !entry.chest && !entry.arm && !entry.waist && !entry.thigh) {
      showToast('أدخل قياساً واحداً على الأقل للحفظ.');
      return;
    }

    state.tapeHistory.push(entry);
    saveState();
    renderTapeHistory();
    showToast('📏 تم حفظ قياسات المازورة بنجاح!');
  }

  function renderTapeHistory() {
    const listEl = document.getElementById('tape-history-list');
    if (!listEl) return;
    if (!state.tapeHistory.length) {
      listEl.innerHTML = `<div class="empty-state">لا توجد قياسات مازورة مسجلة بعد.</div>`;
      return;
    }
    listEl.innerHTML = [...state.tapeHistory]
      .reverse()
      .slice(0, 10)
      .map((t) => {
        const parts = [];
        if (t.shoulders) parts.push(`أكتاف ${t.shoulders}`);
        if (t.chest) parts.push(`صدر ${t.chest}`);
        if (t.arm) parts.push(`ذراع ${t.arm}`);
        if (t.waist) parts.push(`خصر ${t.waist}`);
        if (t.thigh) parts.push(`فخذ ${t.thigh}`);
        return `
          <div class="history-item">
            <strong style="color:var(--accent-2)">${formatShortDate(t.date)}</strong>
            <span style="font-size:0.76rem;color:var(--text-dim)">${parts.join(' • ')} سم</span>
          </div>
        `;
      })
      .join('');
  }

  function compressImageFile(file, maxWidth = 720) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderBeforeAfter() {
    const container = document.getElementById('ba-slider-container');
    const imgBefore = document.getElementById('img-photo-before');
    const imgAfter = document.getElementById('img-photo-after');
    if (!container || !imgBefore || !imgAfter) return;

    if (photos.before || photos.after) {
      container.classList.remove('hidden');
      imgBefore.src = photos.before || photos.after;
      imgAfter.src = photos.after || photos.before;
      updateBeforeAfterSlider((document.getElementById('ba-range') || {}).value || 50);
    } else {
      container.classList.add('hidden');
    }
  }

  function updateBeforeAfterSlider(val) {
    const wrap = document.getElementById('ba-before-wrap');
    const div = document.getElementById('ba-divider');
    const pct = Math.max(0, Math.min(100, Number(val)));
    if (wrap) wrap.style.width = `${pct}%`;
    if (div) div.style.left = `${pct}%`;
  }

  // ===================== TOOLS TAB =====================
  function renderToolsTab() {
    const invEl = document.getElementById('plate-inventory');
    if (invEl) {
      invEl.innerHTML = window.FLASH_DATA.DEFAULT_PLATES.map((p) => {
        const active = state.plateInventory.includes(p);
        return `<button class="plate-chip ${active ? 'active' : ''}" data-plate="${p}" type="button">${p} كجم</button>`;
      }).join('');
    }
  }

  function calculatePlates() {
    const target = parseFloat((document.getElementById('plate-target-weight') || {}).value) || 0;
    const bar = parseFloat((document.getElementById('plate-bar-weight') || {}).value) || 0;
    const resEl = document.getElementById('plate-result');
    if (!resEl) return;

    if (target <= bar) {
      resEl.innerHTML = `<div class="ex-cue">الوزن المطلوب يساوي أو أقل من وزن اليد الفارغة (${bar} كجم).</div>`;
      return;
    }

    let remainingPerSide = (target - bar) / 2;
    const available = [...state.plateInventory].sort((a, b) => b - a);
    const chosen = [];

    available.forEach((plate) => {
      while (remainingPerSide >= plate - 0.001) {
        chosen.push(plate);
        remainingPerSide = Math.round((remainingPerSide - plate) * 100) / 100;
      }
    });

    const loadedWeight = bar + chosen.reduce((a, b) => a + b, 0) * 2;
    const note = remainingPerSide > 0.05
      ? `<p style="color:var(--warning);font-size:0.76rem;margin-top:6px;">أقرب وزن ممكن بالطارات المتوفرة: <strong>${loadedWeight} كجم</strong> (المتبقي ${(remainingPerSide * 2).toFixed(2)} كجم).</p>`
      : `<p style="color:var(--success);font-size:0.76rem;margin-top:6px;">✓ توزيع دقيق 100% — الإجمالي: <strong>${loadedWeight} كجم</strong>.</p>`;

    resEl.innerHTML = `
      <div style="font-weight:800;margin-bottom:4px;">ضع في كل جهة من الدمبل:</div>
      <div class="plate-visual-bar">
        ${chosen.length ? chosen.map((p) => `<span class="plate-disc">${p} كجم</span>`).join('') : '<span class="ex-tag">بدون طارات إضافية</span>'}
      </div>
      ${note}
    `;
  }

  function calculateWarmupWeights() {
    const work = parseFloat((document.getElementById('warmup-work-weight') || {}).value) || 0;
    const resEl = document.getElementById('warmup-calc-result');
    if (!resEl) return;

    if (work <= 0) {
      resEl.innerHTML = `<p style="color:var(--text-dim)">أدخل وزن جولاتك الفعلية أولاً.</p>`;
      return;
    }

    const roundHalf = (v) => Math.max(1, Math.round(v * 2) / 2);
    const w50 = roundHalf(work * 0.5);
    const w75 = roundHalf(work * 0.75);
    const w90 = roundHalf(work * 0.9);

    resEl.innerHTML = `
      <div class="rpe-list">
        <div class="rpe-item rpe-6"><strong>الجولة 1</strong><span>50% ➔ <strong>${w50} كجم</strong> × 10 عدات (سريعة وسلسة)</span></div>
        <div class="rpe-item rpe-7"><strong>الجولة 2</strong><span>75% ➔ <strong>${w75} كجم</strong> × 5 عدات (تركيز على المسار)</span></div>
        <div class="rpe-item rpe-8"><strong>الجولة 3</strong><span>90% ➔ <strong>${w90} كجم</strong> × 2 عدة (تجهيز عصبي قبل الوزن الفعلي)</span></div>
      </div>
    `;
  }

  // ===================== MODALS =====================
  function openModal(modalId) {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.remove('hidden');
    document.querySelectorAll('.modal-box').forEach((m) => m.classList.add('hidden'));
    const target = document.getElementById(modalId);
    if (target) target.classList.remove('hidden');
  }

  function closeModals() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
    document.querySelectorAll('.modal-box').forEach((m) => m.classList.add('hidden'));
  }

  // ===================== EVENT BINDING =====================
  function bindEvents() {
    // Header buttons
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      applyTheme(state.theme === 'flash' ? 'electric' : 'flash');
      if (currentTab === 'analytics') renderAnalytics();
      showToast(state.theme === 'electric' ? '⚡ تم تفعيل الثيم الأزرق الكهربائي' : '⚡ تم تفعيل ثيم فلاش الأحمر');
    });

    document.getElementById('btn-wakelock')?.addEventListener('click', toggleWakeLock);

    document.getElementById('btn-open-timer')?.addEventListener('click', () => {
      const bar = document.getElementById('rest-timer-bar');
      if (!bar) return;
      if (bar.classList.contains('hidden')) {
        bar.classList.remove('hidden');
        updateTimerUI();
      } else {
        bar.classList.add('hidden');
      }
    });

    // Bottom Nav
    document.getElementById('bottom-nav')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-item');
      if (btn && btn.dataset.tab) switchTab(btn.dataset.tab);
    });

    // Season select & New season
    document.getElementById('season-select')?.addEventListener('change', (e) => {
      state.activeSeasonId = Number(e.target.value);
      state.activeWeek = 1;
      saveState();
      renderWorkoutTab();
    });

    document.getElementById('btn-new-season')?.addEventListener('click', () => {
      const nextId = Math.max(...state.seasons.map((s) => s.id), 0) + 1;
      const currentPlan = JSON.parse(JSON.stringify(getActiveSeason().plan));
      state.seasons.push({
        id: nextId,
        name: `الموسم ${nextId}`,
        createdAt: new Date().toISOString(),
        plan: currentPlan
      });
      state.activeSeasonId = nextId;
      state.activeWeek = 1;
      saveState();
      renderWorkoutTab();
      showToast(`⚡ انطلق الموسم ${nextId} (12 أسبوع جديدة)!`);
    });

    // Week strip
    document.getElementById('week-strip')?.addEventListener('click', (e) => {
      const pill = e.target.closest('.week-pill');
      if (!pill) return;
      state.activeWeek = Number(pill.dataset.week);
      saveState();
      renderWorkoutTab();
    });

    // Day strip
    document.getElementById('day-strip')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.day-btn');
      if (!btn) return;
      state.activeDayId = btn.dataset.day;
      saveState();
      renderWorkoutTab();
    });

    // Mannequin controls
    document.getElementById('btn-flip-mannequin')?.addEventListener('click', () => {
      mannequinSide = mannequinSide === 'front' ? 'back' : 'front';
      renderMannequinSection(getActiveDay());
    });

    document.getElementById('btn-mannequin-mode')?.addEventListener('click', () => {
      mannequinMode = mannequinMode === 'target' ? 'recovery' : 'target';
      renderMannequinSection(getActiveDay());
    });

    // Warmup accordion & checkboxes
    document.getElementById('btn-toggle-warmup')?.addEventListener('click', () => {
      warmupOpen = !warmupOpen;
      renderWarmupSection(getActiveDay());
    });

    document.getElementById('warmup-list')?.addEventListener('change', (e) => {
      const cb = e.target;
      if (cb.type !== 'checkbox') return;
      const day = getActiveDay();
      if (day.isRest) return;
      const draft = ensureDraftForDay(day);
      draft.warmupDone = draft.warmupDone || {};
      draft.warmupDone[cb.dataset.warmupIdx] = cb.checked;
      saveState();
      cb.closest('.warmup-step')?.classList.toggle('done', cb.checked);
    });

    document.getElementById('btn-open-warmup-calc')?.addEventListener('click', () => {
      switchTab('tools');
      setTimeout(() => document.getElementById('warmup-work-weight')?.focus(), 200);
    });

    // Exercises interactive delegation
    const exContainer = document.getElementById('exercises-container');
    exContainer?.addEventListener('input', (e) => {
      const day = getActiveDay();
      const draft = ensureDraftForDay(day);

      if (e.target.dataset.action === 'ex-note') {
        const exIdx = Number(e.target.dataset.exIdx);
        if (draft.exercises[exIdx]) {
          draft.exercises[exIdx].note = e.target.value;
          saveState();
        }
        return;
      }

      const row = e.target.closest('.set-row');
      if (!row) return;
      const exIdx = Number(row.dataset.exIdx);
      const setIdx = Number(row.dataset.setIdx);
      const field = e.target.dataset.field;
      if (draft.exercises[exIdx] && draft.exercises[exIdx].sets[setIdx] && field) {
        draft.exercises[exIdx].sets[setIdx][field] = e.target.value;
        saveState();
      }
    });

    exContainer?.addEventListener('change', (e) => {
      const row = e.target.closest('.set-row');
      if (!row || e.target.dataset.field !== 'rpe') return;
      const draft = ensureDraftForDay(getActiveDay());
      const exIdx = Number(row.dataset.exIdx);
      const setIdx = Number(row.dataset.setIdx);
      if (draft.exercises[exIdx] && draft.exercises[exIdx].sets[setIdx]) {
        draft.exercises[exIdx].sets[setIdx].rpe = e.target.value;
        saveState();
      }
    });

    exContainer?.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'open-rpe') {
        openModal('modal-rpe-guide');
        return;
      }

      const day = getActiveDay();
      const draft = ensureDraftForDay(day);

      if (action === 'toggle-set') {
        const row = target.closest('.set-row');
        if (!row) return;
        const exIdx = Number(row.dataset.exIdx);
        const setIdx = Number(row.dataset.setIdx);
        const ex = draft.exercises[exIdx];
        const set = ex && ex.sets[setIdx];
        if (!set) return;

        set.done = !set.done;
        saveState();

        row.classList.toggle('done', set.done);
        target.classList.toggle('checked', set.done);
        target.textContent = set.done ? '✓' : '○';

        const card = row.closest('.ex-card');
        if (card) card.classList.toggle('all-done', ex.sets.every((s) => s.done));

        updateChargeProgress(draft);

        if (set.done) {
          playTone(760, 0.08, 'sine', 0.12);
          vibrate(35);
          startRestTimer(ex.rest || 90);
        }
        return;
      }

      const exIdx = Number(target.dataset.exIdx);

      if (action === 'add-set') {
        const ex = draft.exercises[exIdx];
        if (!ex) return;
        const last = ex.sets[ex.sets.length - 1] || { weight: '', reps: '', rpe: '8' };
        ex.sets.push({ weight: last.weight, reps: last.reps, rpe: last.rpe, done: false });
        saveState();
        renderWorkoutTab();
      } else if (action === 'swap-ex') {
        openQuickSwapModal(exIdx);
      } else if (action === 'edit-ex') {
        openExerciseEditor(exIdx);
      } else if (action === 'del-ex') {
        const ex = draft.exercises[exIdx];
        if (!ex) return;
        if (!confirm(`حذف تمرين «${ex.name}» من هذا اليوم؟`)) return;
        draft.exercises.splice(exIdx, 1);
        const pIdx = day.exercises.findIndex((p) => p.id === ex.id);
        if (pIdx >= 0) day.exercises.splice(pIdx, 1);
        saveState();
        renderWorkoutTab();
        showToast('تم حذف التمرين.');
      }
    });

    // Workout footer buttons
    document.getElementById('btn-add-exercise')?.addEventListener('click', () => openExerciseEditor(null));
    document.getElementById('btn-finish-workout')?.addEventListener('click', finishWorkoutSession);
    document.getElementById('btn-save-exercise')?.addEventListener('click', saveExerciseFromEditor);

    // Summary image download
    document.getElementById('btn-download-summary-img')?.addEventListener('click', () => {
      if (!lastSummaryDataUrl) {
        showToast('جارٍ تجهيز البطاقة، حاول مرة أخرى.');
        return;
      }
      const a = document.createElement('a');
      a.href = lastSummaryDataUrl;
      a.download = `FLASH-Workout-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('📸 تم حفظ بطاقة الإنجاز في جهازك!');
    });

    // Floating Rest Timer controls
    document.getElementById('rest-timer-bar')?.addEventListener('click', (e) => {
      const preset = e.target.closest('.t-preset');
      if (preset) {
        startRestTimer(Number(preset.dataset.sec));
      }
    });
    document.getElementById('btn-timer-toggle')?.addEventListener('click', toggleTimerPause);
    document.getElementById('btn-timer-minus')?.addEventListener('click', () => adjustTimer(-15));
    document.getElementById('btn-timer-plus')?.addEventListener('click', () => adjustTimer(15));
    document.getElementById('btn-timer-close')?.addEventListener('click', closeRestTimer);

    // Analytics filters
    document.getElementById('analytics-period-filter')?.addEventListener('change', renderAnalytics);
    document.getElementById('analytics-exercise-select')?.addEventListener('change', () => renderSelectedProgressChart());
    document.getElementById('analytics-metric-select')?.addEventListener('change', () => renderSelectedProgressChart());

    // Metrics sub-tabs
    document.getElementById('metrics-subnav')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.sub-tab');
      if (!btn) return;
      const sub = btn.dataset.sub;
      document.querySelectorAll('#metrics-subnav .sub-tab').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('metrics-panel-inbody')?.classList.toggle('hidden', sub !== 'inbody');
      document.getElementById('metrics-panel-measurements')?.classList.toggle('hidden', sub !== 'measurements');
    });

    document.getElementById('btn-save-metrics')?.addEventListener('click', handleSaveMetrics);
    document.getElementById('btn-save-tape')?.addEventListener('click', handleSaveTape);

    // Before/After Photos
    document.getElementById('input-photo-before')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        photos.before = await compressImageFile(file);
        savePhotos();
        renderBeforeAfter();
        showToast('تم حفظ صورة «قبل» محلياً في جهازك.');
      } catch (_) {
        showToast('تعذر تحميل الصورة.');
      }
    });

    document.getElementById('input-photo-after')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        photos.after = await compressImageFile(file);
        savePhotos();
        renderBeforeAfter();
        showToast('تم حفظ صورة «بعد» محلياً في جهازك.');
      } catch (_) {
        showToast('تعذر تحميل الصورة.');
      }
    });

    document.getElementById('ba-range')?.addEventListener('input', (e) => {
      updateBeforeAfterSlider(e.target.value);
    });

    // Tools: Plates & Warmup Calc & Export/Import
    document.getElementById('plate-inventory')?.addEventListener('click', (e) => {
      const chip = e.target.closest('.plate-chip');
      if (!chip) return;
      const val = parseFloat(chip.dataset.plate);
      const idx = state.plateInventory.indexOf(val);
      if (idx >= 0) {
        if (state.plateInventory.length > 1) state.plateInventory.splice(idx, 1);
      } else {
        state.plateInventory.push(val);
      }
      saveState();
      renderToolsTab();
    });

    document.getElementById('btn-calc-plates')?.addEventListener('click', calculatePlates);
    document.getElementById('btn-calc-warmup')?.addEventListener('click', calculateWarmupWeights);

    document.getElementById('btn-export-excel')?.addEventListener('click', () => {
      const scope = (document.getElementById('export-scope-select') || {}).value || 'current';
      const res = window.FLASH_EXPORT.exportToExcel(state, scope);
      showToast(res.format === 'XLSX' ? '📊 تم تصدير ملف الإكسل (.xlsx) بنجاح!' : '📊 تم التصدير بصيغة CSV (بدون إنترنت).');
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      window.FLASH_EXPORT.exportBackupJSON(state);
      showToast('💾 تم حفظ النسخة الاحتياطية الكاملة (JSON).');
    });

    document.getElementById('input-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      window.FLASH_EXPORT.importBackupJSON(
        file,
        (restored) => {
          state = Object.assign(createInitialState(), restored);
          saveState();
          applyTheme(state.theme);
          renderWorkoutTab();
          showToast('✓ تمت استعادة النسخة الاحتياطية بنجاح!');
        },
        (errMsg) => showToast(`خطأ: ${errMsg}`)
      );
      e.target.value = '';
    });

    // Modal closing
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModals);
    });
    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModals();
    });
  }

  // ===================== SERVICE WORKER =====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // ===================== BOOTSTRAP =====================
  function init() {
    loadState();
    loadPhotos();
    applyTheme(state.theme);
    bindEvents();
    renderWorkoutTab();
    renderToolsTab();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
