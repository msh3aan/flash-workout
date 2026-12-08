/* =========================================================
   FLASH WORKOUT — Excel (.xlsx) Export & JSON Backup Engine
   Multi-sheet RTL Workbook + Offline CSV Fallback
   ========================================================= */

(function () {
  function formatDateYMD(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function calcE1RM(weight, reps) {
    const w = parseFloat(weight) || 0;
    const r = parseFloat(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return Math.round(w * 10) / 10;
    return Math.round(w * (1 + r / 30) * 10) / 10;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 800);
  }

  function buildCSVFallback(headers, rows, filename) {
    const escape = (val) => {
      const s = String(val == null ? '' : val);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [headers.map(escape).join(',')];
    rows.forEach((r) => lines.push(r.map(escape).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename);
  }

  function setSheetRTL(ws, colWidths) {
    ws['!views'] = [{ rightToLeft: true }];
    if (colWidths && colWidths.length) {
      ws['!cols'] = colWidths.map((wch) => ({ wch }));
    }
  }

  function exportToExcel(state, scope) {
    const isAll = scope === 'all';
    const activeSeasonId = state.activeSeasonId;
    const history = (state.history || []).filter((s) => isAll || s.seasonId === activeSeasonId);
    const metrics = state.metricsHistory || [];
    const tape = state.tapeHistory || [];
    const prs = state.prs || {};

    const todayStr = formatDateYMD(new Date());
    const scopeTag = isAll ? 'Lifelong' : `Season-${activeSeasonId}`;

    // Sheet 1: Sessions Summary
    const sessionsRows = history.map((s) => ({
      'التاريخ': formatDateYMD(s.date),
      'الموسم': s.seasonName || `الموسم ${s.seasonId || 1}`,
      'الأسبوع': s.week || 1,
      'اليوم': s.dayTitle || s.dayName || '',
      'الجولات المنجزة': s.completedSets || 0,
      'إجمالي الأوزان (كجم)': Math.round(s.totalVolume || 0),
      'أرقام قياسية جديدة': s.newPRs || 0
    }));

    // Sheet 2: Detailed Sets Log
    const detailRows = [];
    history.forEach((s) => {
      (s.exercises || []).forEach((ex) => {
        (ex.sets || []).forEach((set, idx) => {
          if (!set.done && !set.weight && !set.reps) return;
          const w = parseFloat(set.weight) || 0;
          const r = parseFloat(set.reps) || 0;
          detailRows.push({
            'التاريخ': formatDateYMD(s.date),
            'الموسم': s.seasonName || `الموسم ${s.seasonId || 1}`,
            'الأسبوع': s.week || 1,
            'اليوم': s.dayTitle || '',
            'التمرين': ex.name || '',
            'العضلة': window.FLASH_DATA ? window.FLASH_DATA.getMuscleLabel(ex.muscle) : (ex.muscle || ''),
            'الجولة': idx + 1,
            'الوزن (كجم)': w,
            'العدات': r,
            'الشدة (RPE)': set.rpe || '',
            'القوة التقديرية (1RM)': calcE1RM(w, r),
            'الحجم (Volume)': Math.round(w * r),
            'ملاحظات': ex.note || ''
          });
        });
      });
    });

    // Sheet 3: Personal Records (PRs)
    const prRows = Object.values(prs).map((pr) => ({
      'التمرين': pr.name || '',
      'أعلى وزن (كجم)': pr.weight || 0,
      'العدات': pr.reps || 0,
      'أعلى 1RM تقديري': pr.e1rm || 0,
      'التاريخ': formatDateYMD(pr.date)
    }));

    // Sheet 4: Body & InBody Metrics
    const metricsRows = metrics.map((m) => ({
      'التاريخ': formatDateYMD(m.date),
      'الوزن (كجم)': m.weight || '',
      'الطول (سم)': m.height || '',
      'العضلات (كجم)': m.muscleKg || '',
      'نسبة العضلات (%)': m.musclePct || '',
      'الدهون (كجم)': m.fatKg || '',
      'نسبة الدهون (%)': m.fatPct || '',
      'BMI': m.bmi || '',
      'FFMI': m.ffmi || '',
      'نوع البنية (C-I-D)': (m.cid && m.cid.type) || '',
      'السعرات المستهدفة': m.targetCalories || '',
      'البروتين اليومي (جم)': m.targetProtein || ''
    }));

    // Sheet 5: Tape Measurements
    const tapeRows = tape.map((t) => ({
      'التاريخ': formatDateYMD(t.date),
      'الأكتاف (سم)': t.shoulders || '',
      'الصدر (سم)': t.chest || '',
      'الذراع (سم)': t.arm || '',
      'الخصر (سم)': t.waist || '',
      'الفخذ (سم)': t.thigh || ''
    }));

    if (!window.XLSX) {
      // Offline CSV Fallback
      const headers = ['التاريخ', 'الموسم', 'الأسبوع', 'اليوم', 'التمرين', 'الجولة', 'الوزن', 'العدات', 'RPE', '1RM', 'Volume'];
      const rows = detailRows.map((r) => [
        r['التاريخ'], r['الموسم'], r['الأسبوع'], r['اليوم'], r['التمرين'],
        r['الجولة'], r['الوزن (كجم)'], r['العدات'], r['الشدة (RPE)'],
        r['القوة التقديرية (1RM)'], r['الحجم (Volume)']
      ]);
      buildCSVFallback(headers, rows, `FLASH-${scopeTag}-${todayStr}.csv`);
      return { ok: true, format: 'CSV' };
    }

    const wb = window.XLSX.utils.book_new();

    const wsSessions = window.XLSX.utils.json_to_sheet(
      sessionsRows.length ? sessionsRows : [{ 'تنبيه': 'لا توجد حصص مسجلة في هذا النطاق بعد' }]
    );
    setSheetRTL(wsSessions, [14, 16, 10, 24, 16, 20, 16]);
    window.XLSX.utils.book_append_sheet(wb, wsSessions, 'ملخص الحصص');

    const wsDetails = window.XLSX.utils.json_to_sheet(
      detailRows.length ? detailRows : [{ 'تنبيه': 'لا توجد جولات مسجلة بعد' }]
    );
    setSheetRTL(wsDetails, [13, 14, 9, 22, 28, 16, 8, 12, 9, 10, 16, 14, 24]);
    window.XLSX.utils.book_append_sheet(wb, wsDetails, 'سجل التمارين');

    const wsPRs = window.XLSX.utils.json_to_sheet(
      prRows.length ? prRows : [{ 'تنبيه': 'لم تُسجّل أرقام قياسية بعد' }]
    );
    setSheetRTL(wsPRs, [30, 16, 10, 16, 14]);
    window.XLSX.utils.book_append_sheet(wb, wsPRs, 'الأرقام القياسية');

    const wsMetrics = window.XLSX.utils.json_to_sheet(
      metricsRows.length ? metricsRows : [{ 'تنبيه': 'لا توجد قياسات InBody مسجلة بعد' }]
    );
    setSheetRTL(wsMetrics, [13, 12, 12, 14, 14, 12, 14, 10, 10, 14, 16, 16]);
    window.XLSX.utils.book_append_sheet(wb, wsMetrics, 'قياسات الجسم');

    const wsTape = window.XLSX.utils.json_to_sheet(
      tapeRows.length ? tapeRows : [{ 'تنبيه': 'لا توجد قياسات مازورة مسجلة بعد' }]
    );
    setSheetRTL(wsTape, [14, 14, 14, 14, 14, 14]);
    window.XLSX.utils.book_append_sheet(wb, wsTape, 'المازورة');

    const wbOut = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbOut], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    triggerDownload(blob, `FLASH-Workout-${scopeTag}-${todayStr}.xlsx`);
    return { ok: true, format: 'XLSX' };
  }

  function exportBackupJSON(state) {
    const payload = {
      app: 'FLASH_WORKOUT',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `FLASH-Backup-${formatDateYMD(new Date())}.json`);
  }

  function importBackupJSON(file, onSuccess, onError) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const data = parsed && parsed.data ? parsed.data : parsed;
        if (!data || typeof data !== 'object' || (!data.seasons && !data.history)) {
          throw new Error('صيغة ملف النسخة الاحتياطية غير صالحة');
        }
        if (typeof onSuccess === 'function') onSuccess(data);
      } catch (err) {
        if (typeof onError === 'function') onError(err.message || 'تعذر قراءة الملف');
      }
    };
    reader.onerror = () => {
      if (typeof onError === 'function') onError('فشل فتح الملف');
    };
    reader.readAsText(file);
  }

  window.FLASH_EXPORT = {
    exportToExcel,
    exportBackupJSON,
    importBackupJSON,
    calcE1RM
  };
})();
