/* =========================================================
   FLASH WORKOUT — Scientific Body & InBody Analyzer
   BMI • ACE Body Fat • Janssen SMM • FFMI • C-I-D • Macros
   ========================================================= */

(function () {
  const TARGET_FAT_MAP = {
    male: { athlete: 12, fitness: 15, healthy: 18 },
    female: { athlete: 18, fitness: 22, healthy: 25 }
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function classifyBMI(bmi) {
    if (bmi < 18.5) return { text: 'نحافة', color: '#29B6F6' };
    if (bmi < 25) return { text: 'وزن مثالي', color: '#00E676' };
    if (bmi < 30) return { text: 'زيادة وزن', color: '#FFB300' };
    return { text: 'سمنة', color: '#FF3B4E' };
  }

  function classifyFat(fatPct, gender) {
    if (gender === 'female') {
      if (fatPct < 14) return { text: 'دهون أساسية', color: '#29B6F6' };
      if (fatPct <= 20) return { text: 'رياضي متقدم', color: '#00E676' };
      if (fatPct <= 24) return { text: 'لياقة ممتازة', color: '#00E676' };
      if (fatPct <= 31) return { text: 'مقبول طبيعي', color: '#FFB300' };
      return { text: 'مرتفع', color: '#FF3B4E' };
    }
    if (fatPct < 6) return { text: 'دهون أساسية', color: '#29B6F6' };
    if (fatPct <= 13) return { text: 'رياضي متقدم', color: '#00E676' };
    if (fatPct <= 17) return { text: 'لياقة ممتازة', color: '#00E676' };
    if (fatPct <= 24) return { text: 'مقبول طبيعي', color: '#FFB300' };
    return { text: 'مرتفع', color: '#FF3B4E' };
  }

  function classifyMusclePct(musclePct, gender) {
    if (gender === 'female') {
      if (musclePct < 30) return { text: 'منخفض', color: '#FF3B4E' };
      if (musclePct < 35) return { text: 'طبيعي', color: '#FFB300' };
      if (musclePct < 41) return { text: 'رياضي', color: '#00E676' };
      return { text: 'متقدم جداً', color: '#29B6F6' };
    }
    if (musclePct < 38) return { text: 'منخفض', color: '#FF3B4E' };
    if (musclePct < 44) return { text: 'طبيعي', color: '#FFB300' };
    if (musclePct < 50) return { text: 'رياضي', color: '#00E676' };
    return { text: 'متقدم جداً', color: '#29B6F6' };
  }

  function classifyFFMI(ffmi, gender) {
    if (gender === 'female') {
      if (ffmi < 14) return { text: 'منخفض', color: '#FF3B4E' };
      if (ffmi < 16) return { text: 'طبيعي', color: '#FFB300' };
      if (ffmi < 18) return { text: 'رياضي', color: '#00E676' };
      return { text: 'نخبوي', color: '#29B6F6' };
    }
    if (ffmi < 18) return { text: 'منخفض', color: '#FF3B4E' };
    if (ffmi < 20) return { text: 'طبيعي', color: '#FFB300' };
    if (ffmi < 22) return { text: 'رياضي قوي', color: '#00E676' };
    return { text: 'متقدم / نخبوي', color: '#29B6F6' };
  }

  function analyze(raw) {
    const weight = parseFloat(raw.weight);
    const heightCm = parseFloat(raw.height);
    const age = parseFloat(raw.age) || 25;
    const gender = raw.gender === 'female' ? 'female' : 'male';
    const activity = parseFloat(raw.activity) || 1.55;
    const goal = raw.goal || 'maintain';
    const targetLevel = raw.fatTarget || 'fitness';

    if (!weight || weight <= 0 || !heightCm || heightCm <= 0) {
      return null;
    }

    const hM = heightCm / 100;
    const bmi = weight / (hM * hM);

    // Resolve Fat (kg & %)
    let fatKg = parseFloat(raw.fatKg);
    let fatPct = parseFloat(raw.fatPct);

    if (fatKg > 0 && !(fatPct > 0)) {
      fatPct = (fatKg / weight) * 100;
    } else if (fatPct > 0 && !(fatKg > 0)) {
      fatKg = (fatPct / 100) * weight;
    } else if (!(fatKg > 0) && !(fatPct > 0)) {
      // Deurenberg fallback estimate if user only enters weight/height/age
      const sexFactor = gender === 'male' ? 1 : 0;
      fatPct = clamp(1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4, 5, 55);
      fatKg = (fatPct / 100) * weight;
    }

    fatPct = clamp(fatPct, 3, 65);
    fatKg = clamp(fatKg, 1, weight * 0.7);

    const leanMass = Math.max(weight - fatKg, weight * 0.35);

    // Resolve Skeletal Muscle Mass (kg)
    let muscleKg = parseFloat(raw.muscleKg);
    const hasExactMuscle = muscleKg > 0;
    if (!hasExactMuscle) {
      // Estimate SMM from Lean Body Mass (~52% male, ~48% female)
      muscleKg = leanMass * (gender === 'male' ? 0.52 : 0.48);
    }
    const musclePct = (muscleKg / weight) * 100;

    // Normalized FFMI
    const rawFfmi = leanMass / (hM * hM);
    const ffmi = rawFfmi + 6.1 * (1.8 - hM);

    // Fat Control (ACE Target)
    const targetFatPct = (TARGET_FAT_MAP[gender] && TARGET_FAT_MAP[gender][targetLevel]) || 15;
    const idealTotalForFat = leanMass / (1 - targetFatPct / 100);
    const targetFatKg = idealTotalForFat - leanMass;
    const fatControlKg = targetFatKg - fatKg;

    let fatControlText = '';
    if (Math.abs(fatControlKg) < 0.4) {
      fatControlText = `ممتاز! أنت ضمن هدف الدهون (${targetFatPct}%)`;
    } else if (fatControlKg < 0) {
      fatControlText = `للوصول إلى ${targetFatPct}% دهون بدون خسارة عضل`;
    } else {
      fatControlText = `دهونك أقل من الهدف (${targetFatPct}%) — هامش ممتاز للبناء`;
    }

    // Muscle Control (Standard Reference)
    const stdWeight = (gender === 'male' ? 22 : 21) * hM * hM;
    const stdMuscle = stdWeight * (gender === 'male' ? 0.45 : 0.36);
    const targetMuscle = stdWeight * (gender === 'male' ? 0.48 : 0.38);
    const muscleDiff = targetMuscle - muscleKg;
    const muscleControlKg = muscleDiff > 0.3 ? muscleDiff : 0;
    const muscleControlText = muscleControlKg > 0
      ? `لبناء كتلة عضلية رياضية متناسقة مع طولك`
      : `كتلتك العضلية فوق المعدل الرياضي — استمر بالتطور!`;

    // C-I-D InBody Composition Shape
    const stdFat = stdWeight * (gender === 'male' ? 0.15 : 0.23);
    const wScore = Math.round((weight / stdWeight) * 100);
    const mScore = Math.round((muscleKg / stdMuscle) * 100);
    const fScore = Math.round((fatKg / stdFat) * 100);

    let cidType = 'I';
    let cidTitle = 'بنية I — متوازنة';
    let cidDesc = 'الوزن والعضلات والدهون في خطوط متقاربة؛ استمر بالتطور التدريجي للأوزان.';

    if (mScore >= wScore + 5 && mScore >= fScore + 10) {
      cidType = 'D';
      cidTitle = 'بنية D — رياضية مثالية';
      cidDesc = 'العضلات تتقدم بوضوح على الوزن والدهون — هذا هو الشكل الرياضي الأفضل في تحليل InBody.';
    } else if (mScore <= wScore - 5 && fScore >= mScore + 10) {
      cidType = 'C';
      cidTitle = 'بنية C — تحتاج إعادة تشكيل';
      cidDesc = 'نسبة الدهون أعلى من تطور العضل؛ ركز على المقاومة وتغطية البروتين مع عجز سعرات معتدل.';
    }

    // BMR (Katch-McArdle when fat is given, else Mifflin-St Jeor)
    const bmrKatch = 370 + 21.6 * leanMass;
    const bmrMifflin = 10 * weight + 6.25 * heightCm - 5 * age + (gender === 'male' ? 5 : -161);
    const bmr = (raw.fatKg || raw.fatPct) ? bmrKatch : bmrMifflin;
    const tdee = bmr * activity;

    let targetCalories = tdee;
    let proteinPerKg = 1.9;
    if (goal === 'cut') {
      targetCalories = Math.max(gender === 'male' ? 1500 : 1250, tdee - 450);
      proteinPerKg = 2.1;
    } else if (goal === 'bulk') {
      targetCalories = tdee + 280;
      proteinPerKg = 1.9;
    }

    // Protein calculated smartly based on lean mass to avoid overestimating at high BF%
    const proteinBase = fatPct > 25 ? leanMass * 2.3 : weight * proteinPerKg;
    const targetProtein = Math.round(clamp(proteinBase, 80, 260));

    const idealMin = round1(18.5 * hM * hM);
    const idealMax = round1(24.9 * hM * hM);

    return {
      weight: round1(weight),
      height: round1(heightCm),
      age,
      gender,
      muscleKg: round1(muscleKg),
      hasExactMuscle,
      musclePct: round1(musclePct),
      fatKg: round1(fatKg),
      fatPct: round1(fatPct),
      leanMass: round1(leanMass),
      bmi: round1(bmi),
      ffmi: round1(ffmi),
      bmiStatus: classifyBMI(bmi),
      fatStatus: classifyFat(fatPct, gender),
      muscleStatus: classifyMusclePct(musclePct, gender),
      ffmiStatus: classifyFFMI(ffmi, gender),
      targetFatPct,
      fatControlKg: round1(fatControlKg),
      fatControlText,
      muscleControlKg: round1(muscleControlKg),
      muscleControlText,
      cid: { type: cidType, title: cidTitle, desc: cidDesc, wScore, mScore, fScore },
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetCalories: Math.round(targetCalories),
      targetProtein,
      idealRange: `${idealMin}–${idealMax}`
    };
  }

  function buildGaugeCard(label, valueText, ratio, statusObj) {
    const pct = clamp(ratio, 0.04, 1);
    const arcLen = 157; // Half circle r=50 -> pi*50 ≈ 157
    const offset = arcLen * (1 - pct);
    const color = statusObj.color || '#FF1E2D';

    return `
      <div class="gauge-card">
        <svg class="gauge-svg" viewBox="0 0 120 70">
          <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="9" stroke-linecap="round"/>
          <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
                stroke-dasharray="${arcLen}" stroke-dashoffset="${offset.toFixed(1)}"
                style="filter: drop-shadow(0 0 6px ${color}); transition: stroke-dashoffset 0.5s ease;"/>
        </svg>
        <div class="gauge-value" style="color:${color}">${valueText}</div>
        <div class="gauge-label">${label}</div>
        <span class="gauge-status" style="background:${color}22; color:${color}; border:1px solid ${color}55">${statusObj.text}</span>
      </div>
    `;
  }

  function renderGauges(containerEl, analysis) {
    if (!containerEl) return;
    if (!analysis) {
      containerEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1">أدخل وزنك وطولك أعلاه واضغط «احسب واحفظ» لعرض العدادات العلمية.</div>`;
      return;
    }

    const bmiRatio = (analysis.bmi - 14) / (36 - 14);
    const fatRatio = (analysis.fatPct - 5) / (40 - 5);
    const muscleRatio = (analysis.musclePct - 24) / (56 - 24);
    const ffmiRatio = (analysis.ffmi - 13) / (26 - 13);

    containerEl.innerHTML = [
      buildGaugeCard('مؤشر الكتلة (BMI)', analysis.bmi.toFixed(1), bmiRatio, analysis.bmiStatus),
      buildGaugeCard('نسبة الدهون (ACE)', `${analysis.fatPct.toFixed(1)}%`, fatRatio, analysis.fatStatus),
      buildGaugeCard('نسبة العضلات (SMM)', `${analysis.musclePct.toFixed(1)}%`, muscleRatio, analysis.muscleStatus),
      buildGaugeCard('مؤشر العضل (FFMI)', analysis.ffmi.toFixed(1), ffmiRatio, analysis.ffmiStatus)
    ].join('');
  }

  function renderCID(containerEl, analysis) {
    if (!containerEl) return;
    if (!analysis) {
      containerEl.innerHTML = `<div class="empty-state">مخطط InBody (C - I - D) سيظهر تلقائياً بعد إدخال البيانات.</div>`;
      return;
    }

    const { type, title, desc, wScore, mScore, fScore } = analysis.cid;
    const toBarWidth = (score) => clamp((score / 160) * 100, 12, 100);

    containerEl.innerHTML = `
      <div class="cid-header">
        <span>تحليل شكل الجسم (InBody C-I-D)</span>
        <span class="cid-badge">${title}</span>
      </div>
      <div class="cid-bar-row">
        <div class="cid-bar-label">
          <span>الوزن (${analysis.weight} كجم)</span>
          <strong>${wScore}% من المعيار</strong>
        </div>
        <div class="cid-track">
          <div class="cid-fill" style="width:${toBarWidth(wScore)}%; background: linear-gradient(90deg, #29B6F6, #00E5FF);"></div>
        </div>
      </div>
      <div class="cid-bar-row">
        <div class="cid-bar-label">
          <span>العضلات الهيكلية (${analysis.muscleKg} كجم)</span>
          <strong>${mScore}% من المعيار</strong>
        </div>
        <div class="cid-track">
          <div class="cid-fill" style="width:${toBarWidth(mScore)}%; background: linear-gradient(90deg, #00C853, #00E676);"></div>
        </div>
      </div>
      <div class="cid-bar-row">
        <div class="cid-bar-label">
          <span>كتلة الدهون (${analysis.fatKg} كجم)</span>
          <strong>${fScore}% من المعيار</strong>
        </div>
        <div class="cid-track">
          <div class="cid-fill" style="width:${toBarWidth(fScore)}%; background: linear-gradient(90deg, #FF6D00, #FF1E2D);"></div>
        </div>
      </div>
      <p style="font-size:0.75rem; color:var(--text-dim); margin-top:8px;">
        <strong style="color:var(--accent-2)">النتيجة (${type}):</strong> ${desc}
      </p>
    `;
  }

  function renderAll(analysis) {
    renderGauges(document.getElementById('gauges-grid'), analysis);
    renderCID(document.getElementById('cid-chart-container'), analysis);

    const fatVal = document.getElementById('control-fat-val');
    const fatNote = document.getElementById('control-fat-note');
    const musVal = document.getElementById('control-muscle-val');
    const musNote = document.getElementById('control-muscle-note');
    const calEl = document.getElementById('cal-target');
    const proEl = document.getElementById('protein-target');
    const idealEl = document.getElementById('ideal-weight-range');

    if (!analysis) {
      if (fatVal) fatVal.textContent = '--';
      if (musVal) musVal.textContent = '--';
      if (calEl) calEl.textContent = '--';
      if (proEl) proEl.textContent = '--';
      if (idealEl) idealEl.textContent = '--';
      return;
    }

    if (fatVal) {
      const sign = analysis.fatControlKg > 0 ? '+' : '';
      fatVal.textContent = `${sign}${analysis.fatControlKg.toFixed(1)} كجم`;
      fatVal.style.color = analysis.fatControlKg < -0.4 ? '#FF3B4E' : '#00E676';
    }
    if (fatNote) fatNote.textContent = analysis.fatControlText;

    if (musVal) {
      musVal.textContent = analysis.muscleControlKg > 0 ? `+${analysis.muscleControlKg.toFixed(1)} كجم` : '0.0 كجم ✓';
      musVal.style.color = '#00E676';
    }
    if (musNote) musNote.textContent = analysis.muscleControlText;

    if (calEl) calEl.textContent = analysis.targetCalories.toLocaleString('en-US');
    if (proEl) proEl.textContent = `${analysis.targetProtein}`;
    if (idealEl) idealEl.textContent = analysis.idealRange;
  }

  window.FLASH_METRICS = {
    analyze,
    renderGauges,
    renderCID,
    renderAll
  };
})();
