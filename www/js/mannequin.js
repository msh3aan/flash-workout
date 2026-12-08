/* =========================================================
   FLASH WORKOUT — Interactive Anatomical Mannequin (SVG)
   Supports: Front / Back Views + Target & Recovery Modes
   ========================================================= */

(function () {
  const FRONT_SVG = `
    <svg class="mannequin-svg" viewBox="0 0 240 420" xmlns="http://www.w3.org/2000/svg" aria-label="المانيكان العضلي الأمامي">
      <defs>
        <linearGradient id="bodyBaseF" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#1A1F2E"/>
          <stop offset="100%" stop-color="#11141F"/>
        </linearGradient>
      </defs>

      <!-- Base Silhouette (Head, Neck, Forearms, Hands, Knees, Feet) -->
      <g fill="url(#bodyBaseF)" stroke="rgba(255,255,255,0.12)" stroke-width="1.2">
        <!-- Head & Neck -->
        <ellipse cx="120" cy="30" rx="16" ry="20"/>
        <path d="M109 47 L131 47 L135 63 L105 63 Z"/>
        <!-- Traps Collar -->
        <path d="M105 61 Q90 66 76 74 L105 76 Z"/>
        <path d="M135 61 Q150 66 164 74 L135 76 Z"/>
        <!-- Forearms & Hands -->
        <path d="M53 150 L43 196 L35 215 L44 219 L54 198 L65 153 Z"/>
        <path d="M187 150 L197 196 L205 215 L196 219 L186 198 L175 153 Z"/>
        <!-- Pelvis / Waist Base -->
        <path d="M88 194 L152 194 L147 224 L120 232 L93 224 Z"/>
        <!-- Knees & Shins Base -->
        <ellipse cx="97" cy="308" rx="11" ry="10"/>
        <ellipse cx="143" cy="308" rx="11" ry="10"/>
        <path d="M89 318 L105 318 L103 386 L91 386 Z"/>
        <path d="M135 318 L151 318 L149 386 L137 386 Z"/>
        <!-- Feet -->
        <path d="M90 386 L104 386 L106 404 Q94 409 84 403 Z"/>
        <path d="M136 386 L150 386 L156 403 Q146 409 134 404 Z"/>
      </g>

      <!-- Upper Chest -->
      <path class="muscle-part" data-muscle="upper_chest" d="M84 79 Q102 72 118 79 L118 93 Q98 92 82 94 Z"/>
      <path class="muscle-part" data-muscle="upper_chest" d="M156 79 Q138 72 122 79 L122 93 Q142 92 158 94 Z"/>

      <!-- Mid/Lower Chest -->
      <path class="muscle-part" data-muscle="chest" d="M82 95 Q100 93 118 95 L118 118 Q98 122 83 111 Z"/>
      <path class="muscle-part" data-muscle="chest" d="M158 95 Q140 93 122 95 L122 118 Q142 122 157 111 Z"/>

      <!-- Side Delts (Outer Shoulder Caps) -->
      <path class="muscle-part" data-muscle="side_delts" d="M74 75 Q58 80 55 103 L66 106 Q70 88 78 82 Z"/>
      <path class="muscle-part" data-muscle="side_delts" d="M166 75 Q182 80 185 103 L174 106 Q170 88 162 82 Z"/>

      <!-- Front Delts -->
      <path class="muscle-part" data-muscle="front_delts" d="M78 81 Q69 91 66 107 L81 106 Q84 93 84 82 Z"/>
      <path class="muscle-part" data-muscle="front_delts" d="M162 81 Q171 91 174 107 L159 106 Q156 93 156 82 Z"/>

      <!-- Biceps -->
      <path class="muscle-part" data-muscle="biceps" d="M58 109 L76 111 L70 151 L54 148 Q52 128 58 109 Z"/>
      <path class="muscle-part" data-muscle="biceps" d="M182 109 L164 111 L170 151 L186 148 Q188 128 182 109 Z"/>

      <!-- Lats (Front Flare) -->
      <path class="muscle-part" data-muscle="lats" d="M82 114 L89 122 L87 148 L79 138 Z"/>
      <path class="muscle-part" data-muscle="lats" d="M158 114 L151 122 L153 148 L161 138 Z"/>

      <!-- Abs (6-Pack Segments) -->
      <rect class="muscle-part" data-muscle="abs" x="103" y="124" width="15" height="16" rx="4"/>
      <rect class="muscle-part" data-muscle="abs" x="122" y="124" width="15" height="16" rx="4"/>
      <rect class="muscle-part" data-muscle="abs" x="103" y="143" width="15" height="16" rx="4"/>
      <rect class="muscle-part" data-muscle="abs" x="122" y="143" width="15" height="16" rx="4"/>
      <rect class="muscle-part" data-muscle="abs" x="104" y="162" width="14" height="17" rx="4"/>
      <rect class="muscle-part" data-muscle="abs" x="122" y="162" width="14" height="17" rx="4"/>
      <path class="muscle-part" data-muscle="abs" d="M106 182 L134 182 L128 202 L112 202 Z"/>

      <!-- Obliques -->
      <path class="muscle-part" data-muscle="obliques" d="M88 124 L100 126 L100 190 L88 186 Q84 156 88 124 Z"/>
      <path class="muscle-part" data-muscle="obliques" d="M152 124 L140 126 L140 190 L152 186 Q156 156 152 124 Z"/>

      <!-- Quads -->
      <path class="muscle-part" data-muscle="quads" d="M84 218 Q74 256 85 298 L106 298 Q110 258 103 224 Z"/>
      <path class="muscle-part" data-muscle="quads" d="M156 218 Q166 256 155 298 L134 298 Q130 258 137 224 Z"/>

      <!-- Adductors (Inner Thigh) -->
      <path class="muscle-part" data-muscle="adductors" d="M105 227 L118 232 L113 288 L106 293 Z"/>
      <path class="muscle-part" data-muscle="adductors" d="M135 227 L122 232 L127 288 L134 293 Z"/>

      <!-- Calves (Front Outer/Inner Edge) -->
      <path class="muscle-part" data-muscle="calves" d="M88 324 Q80 345 88 370 L92 368 L92 325 Z"/>
      <path class="muscle-part" data-muscle="calves" d="M152 324 Q160 345 152 370 L148 368 L148 325 Z"/>
    </svg>
  `;

  const BACK_SVG = `
    <svg class="mannequin-svg" viewBox="0 0 240 420" xmlns="http://www.w3.org/2000/svg" aria-label="المانيكان العضلي الخلفي">
      <defs>
        <linearGradient id="bodyBaseB" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#1A1F2E"/>
          <stop offset="100%" stop-color="#11141F"/>
        </linearGradient>
      </defs>

      <!-- Base Silhouette -->
      <g fill="url(#bodyBaseB)" stroke="rgba(255,255,255,0.12)" stroke-width="1.2">
        <!-- Head & Neck -->
        <ellipse cx="120" cy="30" rx="16" ry="20"/>
        <path d="M109 47 L131 47 L135 63 L105 63 Z"/>
        <!-- Lower Back & Glutes Silhouette -->
        <path d="M95 152 L145 152 L147 188 L93 188 Z"/>
        <path d="M85 188 L119 188 L119 230 Q95 234 83 216 Z"/>
        <path d="M121 188 L155 188 L157 216 Q145 234 121 230 Z"/>
        <!-- Forearms & Hands -->
        <path d="M53 150 L43 196 L35 215 L44 219 L54 198 L65 153 Z"/>
        <path d="M187 150 L197 196 L205 215 L196 219 L186 198 L175 153 Z"/>
        <!-- Back of Knees & Ankles -->
        <path d="M87 298 L109 298 L106 318 L89 318 Z"/>
        <path d="M131 298 L153 298 L151 318 L134 318 Z"/>
        <path d="M92 368 L104 368 L104 398 L91 398 Z"/>
        <path d="M136 368 L148 368 L149 398 L136 398 Z"/>
      </g>

      <!-- Upper & Mid Back (Traps & Rhomboids) -->
      <path class="muscle-part" data-muscle="upper_back" d="M106 62 L134 62 L156 80 L144 122 L120 144 L96 122 L84 80 Z"/>

      <!-- Side Delts (Outer Edge) -->
      <path class="muscle-part" data-muscle="side_delts" d="M74 75 Q57 81 55 104 L65 106 Q69 89 77 82 Z"/>
      <path class="muscle-part" data-muscle="side_delts" d="M166 75 Q183 81 185 104 L175 106 Q171 89 163 82 Z"/>

      <!-- Rear Delts -->
      <path class="muscle-part" data-muscle="rear_delts" d="M77 81 L92 84 L88 106 L67 105 Q70 90 77 81 Z"/>
      <path class="muscle-part" data-muscle="rear_delts" d="M163 81 L148 84 L152 106 L173 105 Q170 90 163 81 Z"/>

      <!-- Lats (Wings) -->
      <path class="muscle-part" data-muscle="lats" d="M83 106 L96 118 L114 148 L96 164 L85 142 Q79 124 83 106 Z"/>
      <path class="muscle-part" data-muscle="lats" d="M157 106 L144 118 L126 148 L144 164 L155 142 Q161 124 157 106 Z"/>

      <!-- Triceps -->
      <path class="muscle-part" data-muscle="triceps" d="M58 109 L78 109 L71 151 L54 149 Q52 128 58 109 Z"/>
      <path class="muscle-part" data-muscle="triceps" d="M182 109 L162 109 L169 151 L186 149 Q188 128 182 109 Z"/>

      <!-- Hamstrings -->
      <path class="muscle-part" data-muscle="hamstrings" d="M84 226 Q79 262 87 297 L109 297 Q112 262 106 232 Z"/>
      <path class="muscle-part" data-muscle="hamstrings" d="M156 226 Q161 262 153 297 L131 297 Q128 262 134 232 Z"/>

      <!-- Adductors (Inner Back Thigh) -->
      <path class="muscle-part" data-muscle="adductors" d="M108 232 L118 234 L115 288 L109 294 Z"/>
      <path class="muscle-part" data-muscle="adductors" d="M132 232 L122 234 L125 288 L131 294 Z"/>

      <!-- Calves (Gastrocnemius) -->
      <path class="muscle-part" data-muscle="calves" d="M87 320 Q80 344 88 370 L106 370 Q113 344 107 320 Z"/>
      <path class="muscle-part" data-muscle="calves" d="M153 320 Q160 344 152 370 L134 370 Q127 344 133 320 Z"/>
    </svg>
  `;

  function computeRecoveryMap(historySessions) {
    const now = Date.now();
    const lastTrained = {};

    (historySessions || []).forEach((session) => {
      const ts = new Date(session.date || session.timestamp || 0).getTime();
      if (!ts) return;

      const muscles = new Set();
      (session.primaryMuscles || []).forEach((m) => muscles.add(m));
      (session.exercises || []).forEach((ex) => {
        if (ex.muscle) muscles.add(ex.muscle);
      });

      muscles.forEach((m) => {
        if (!lastTrained[m] || ts > lastTrained[m]) {
          lastTrained[m] = ts;
        }
      });
    });

    const map = {};
    const allKeys = Object.keys((window.FLASH_DATA && window.FLASH_DATA.MUSCLE_LABELS) || {});
    allKeys.forEach((key) => {
      const ts = lastTrained[key];
      if (!ts) {
        map[key] = { status: 'ready', hours: null, label: 'جاهزة للتمرين' };
        return;
      }
      const hours = (now - ts) / (1000 * 60 * 60);
      if (hours < 24) {
        map[key] = { status: 'high', hours: Math.round(hours), label: 'مجهدة (تحتاج استشفاء)' };
      } else if (hours < 48) {
        map[key] = { status: 'mid', hours: Math.round(hours), label: 'في مرحلة التعافي' };
      } else {
        map[key] = { status: 'ready', hours: Math.round(hours), label: 'جاهزة للتمرين' };
      }
    });

    return map;
  }

  function render(stageEl, legendEl, options) {
    if (!stageEl) return;

    const {
      side = 'front',
      mode = 'target',
      primary = [],
      secondary = [],
      recoveryMap = {},
      onMuscleClick = null
    } = options || {};

    stageEl.innerHTML = side === 'back' ? BACK_SVG : FRONT_SVG;

    const primarySet = new Set(primary);
    const secondarySet = new Set(secondary);

    const parts = stageEl.querySelectorAll('.muscle-part');
    parts.forEach((part) => {
      const key = part.getAttribute('data-muscle');
      part.classList.remove('primary', 'secondary', 'rec-high', 'rec-mid', 'rec-ready');

      if (mode === 'recovery') {
        const info = recoveryMap[key];
        if (info && info.status === 'high') {
          part.classList.add('rec-high');
        } else if (info && info.status === 'mid') {
          part.classList.add('rec-mid');
        } else {
          part.classList.add('rec-ready');
        }
      } else {
        if (primarySet.has(key)) {
          part.classList.add('primary');
        } else if (secondarySet.has(key)) {
          part.classList.add('secondary');
        }
      }

      part.addEventListener('click', () => {
        const label = window.FLASH_DATA ? window.FLASH_DATA.getMuscleLabel(key) : key;
        let statusText = '';
        if (mode === 'recovery') {
          const info = recoveryMap[key];
          statusText = info ? info.label : 'جاهزة للتمرين';
        } else if (primarySet.has(key)) {
          statusText = 'عضلة أساسية اليوم';
        } else if (secondarySet.has(key)) {
          statusText = 'عضلة مساعدة اليوم';
        } else {
          statusText = 'غير مستهدفة اليوم';
        }

        if (typeof onMuscleClick === 'function') {
          onMuscleClick(key, label, statusText);
        }
      });
    });

    if (legendEl) {
      if (mode === 'recovery') {
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-dot" style="background:#FF2E43"></i>مجهدة (&lt; 24س)</span>
          <span class="legend-item"><i class="legend-dot" style="background:#FFB300"></i>تتعافى (24–48س)</span>
          <span class="legend-item"><i class="legend-dot" style="background:#00E676"></i>جاهزة للتمرين</span>
        `;
      } else {
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-dot" style="background:var(--accent)"></i>عضلة أساسية</span>
          <span class="legend-item"><i class="legend-dot" style="background:var(--accent-2)"></i>عضلة مساعدة</span>
          <span class="legend-item"><i class="legend-dot" style="background:#242938;border:1px solid rgba(255,255,255,0.2)"></i>مرتاحة</span>
        `;
      }
    }
  }

  window.FLASH_MANNEQUIN = {
    render,
    computeRecoveryMap
  };
})();
