/* =========================================================
   FLASH WORKOUT — Charts Engine (Chart.js) & Share Card
   Progress Curve • Body Trend • Post-Workout Image Card
   ========================================================= */

(function () {
  const instances = {};

  function getThemeColors() {
    const style = getComputedStyle(document.documentElement);
    return {
      accent: (style.getPropertyValue('--accent') || '#FF1E2D').trim(),
      accent2: (style.getPropertyValue('--accent-2') || '#FFD600').trim(),
      textMain: (style.getPropertyValue('--text-main') || '#F5F7FA').trim(),
      textDim: (style.getPropertyValue('--text-dim') || '#9CA3B5').trim(),
      grid: 'rgba(255, 255, 255, 0.07)'
    };
  }

  function destroyChart(canvasId) {
    if (instances[canvasId]) {
      try {
        instances[canvasId].destroy();
      } catch (_) {}
      delete instances[canvasId];
    }
  }

  function drawCanvasMessage(canvas, message) {
    if (!canvas) return;
    const parent = canvas.parentElement;
    const width = (parent && parent.clientWidth) || 320;
    const height = (parent && parent.clientHeight) || 220;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#9CA3B5';
    ctx.font = '700 14px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, width / 2, height / 2);
  }

  function renderProgressChart(canvasId, points, metricType) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    destroyChart(canvasId);

    if (!window.Chart) {
      drawCanvasMessage(canvas, 'مكتبة الرسوم تحتاج اتصالاً أولياً للتخزين');
      return;
    }

    if (!points || points.length === 0) {
      drawCanvasMessage(canvas, 'لا توجد بيانات مسجلة لهذا التمرين في الفترة المحددة');
      return;
    }

    const colors = getThemeColors();
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 220);
    grad.addColorStop(0, colors.accent + '66');
    grad.addColorStop(1, colors.accent + '05');

    const metricLabels = {
      maxWeight: 'أعلى وزن (كجم)',
      e1rm: 'القوة التقديرية 1RM (كجم)',
      volume: 'حجم التمرين Volume (كجم)'
    };

    instances[canvasId] = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map((p) => p.label),
        datasets: [
          {
            label: metricLabels[metricType] || 'التطور',
            data: points.map((p) => p.value),
            borderColor: colors.accent,
            backgroundColor: grad,
            borderWidth: 3,
            fill: true,
            tension: 0.34,
            pointRadius: 4.5,
            pointHoverRadius: 7,
            pointBackgroundColor: colors.accent2,
            pointBorderColor: '#090B10',
            pointBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: {
              color: colors.textMain,
              font: { family: 'Cairo', weight: '700', size: 12 }
            }
          },
          tooltip: {
            rtl: true,
            backgroundColor: 'rgba(12, 14, 22, 0.95)',
            titleColor: colors.accent2,
            bodyColor: '#FFFFFF',
            borderColor: colors.accent,
            borderWidth: 1,
            padding: 10
          }
        },
        scales: {
          x: {
            ticks: { color: colors.textDim, font: { family: 'Cairo', size: 11 } },
            grid: { color: colors.grid }
          },
          y: {
            beginAtZero: false,
            ticks: { color: colors.textDim, font: { family: 'Cairo', size: 11 } },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  function renderMetricsChart(canvasId, entries) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    destroyChart(canvasId);

    if (!window.Chart) {
      drawCanvasMessage(canvas, 'مكتبة الرسوم تحتاج اتصالاً أولياً للتخزين');
      return;
    }

    if (!entries || entries.length === 0) {
      drawCanvasMessage(canvas, 'احفظ أول قياس جسم لتبدأ متابعة المنحنى مدى الحياة');
      return;
    }

    const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
    const labels = sorted.map((e) => {
      const d = new Date(e.date);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    });

    const colors = getThemeColors();
    const ctx = canvas.getContext('2d');

    instances[canvasId] = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'الوزن (كجم)',
            data: sorted.map((e) => e.weight),
            borderColor: '#29B6F6',
            backgroundColor: 'rgba(41, 182, 246, 0.12)',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 3.5
          },
          {
            label: 'العضلات (كجم)',
            data: sorted.map((e) => e.muscleKg),
            borderColor: '#00E676',
            backgroundColor: 'rgba(0, 230, 118, 0.12)',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 3.5
          },
          {
            label: 'الدهون (كجم)',
            data: sorted.map((e) => e.fatKg),
            borderColor: '#FF3B4E',
            backgroundColor: 'rgba(255, 59, 78, 0.12)',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 3.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: {
              color: colors.textMain,
              font: { family: 'Cairo', weight: '700', size: 11 }
            }
          },
          tooltip: {
            rtl: true,
            backgroundColor: 'rgba(12, 14, 22, 0.95)',
            borderColor: colors.accent,
            borderWidth: 1
          }
        },
        scales: {
          x: {
            ticks: { color: colors.textDim, font: { family: 'Cairo', size: 11 } },
            grid: { color: colors.grid }
          },
          y: {
            ticks: { color: colors.textDim, font: { family: 'Cairo', size: 11 } },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  function renderSummaryCard(canvasId, summary) {
    return new Promise((resolve) => {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return resolve(null);

      const W = 1080;
      const H = 1350;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      const colors = getThemeColors();

      // Background
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#090B10');
      bg.addColorStop(0.55, '#140B12');
      bg.addColorStop(1, '#07080C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle Glow Orbs
      const orb1 = ctx.createRadialGradient(200, 180, 20, 200, 180, 420);
      orb1.addColorStop(0, colors.accent + '44');
      orb1.addColorStop(1, 'transparent');
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, W, H);

      const orb2 = ctx.createRadialGradient(900, 1150, 20, 900, 1150, 420);
      orb2.addColorStop(0, colors.accent2 + '28');
      orb2.addColorStop(1, 'transparent');
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, W, H);

      // Border Frame
      ctx.strokeStyle = colors.accent + '99';
      ctx.lineWidth = 4;
      ctx.strokeRect(44, 44, W - 88, H - 88);

      const finishDraw = (logoImg) => {
        if (logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(W / 2 - 76, 95, 152, 152, 32);
          ctx.clip();
          ctx.drawImage(logoImg, W / 2 - 76, 95, 152, 152);
          ctx.restore();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = colors.accent2;
        ctx.font = '900 54px Cairo, sans-serif';
        ctx.fillText('FLASH WORKOUT', W / 2, 315);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 44px Cairo, sans-serif';
        ctx.fillText(summary.dayTitle || 'حصة تدريبية مكتملة', W / 2, 395);

        ctx.fillStyle = '#9CA3B5';
        ctx.font = '700 30px Cairo, sans-serif';
        ctx.fillText(
          `${summary.seasonLabel || 'الموسم 1'} • الأسبوع ${summary.week || 1} • ${summary.dateLabel || ''}`,
          W / 2,
          452
        );

        // 4 Stat Boxes
        const boxes = [
          { label: 'إجمالي الأوزان', val: `${(summary.totalVolume || 0).toLocaleString('en-US')} كجم` },
          { label: 'الجولات المنجزة', val: `${summary.completedSets || 0} جولة` },
          { label: 'التمارين', val: `${summary.exerciseCount || 0} تمرين` },
          { label: 'أرقام قياسية جديدة', val: `${summary.newPRs || 0} PR 🏆` }
        ];

        const boxW = 440;
        const boxH = 200;
        const startX = 82;
        const startY = 530;
        const gap = 36;

        boxes.forEach((b, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = startX + col * (boxW + gap);
          const y = startY + row * (boxH + gap);

          ctx.fillStyle = 'rgba(20, 24, 36, 0.92)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x, y, boxW, boxH, 24);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#9CA3B5';
          ctx.font = '700 28px Cairo, sans-serif';
          ctx.fillText(b.label, x + boxW / 2, y + 72);

          ctx.fillStyle = i === 3 && summary.newPRs > 0 ? colors.accent2 : '#FFFFFF';
          ctx.font = '900 46px Cairo, sans-serif';
          ctx.fillText(b.val, x + boxW / 2, y + 148);
        });

        // Top Exercise Highlight
        if (summary.topLiftText) {
          ctx.fillStyle = 'rgba(255, 30, 45, 0.14)';
          ctx.strokeStyle = colors.accent + '88';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(82, 1010, W - 164, 140, 24);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = colors.accent2;
          ctx.font = '800 28px Cairo, sans-serif';
          ctx.fillText('⚡ أقوى أداء في الحصة', W / 2, 1062);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 32px Cairo, sans-serif';
          ctx.fillText(summary.topLiftText, W / 2, 1116);
        }

        // Footer
        ctx.fillStyle = '#666E82';
        ctx.font = '700 26px Cairo, sans-serif';
        ctx.fillText('⚡ نظام فلاش للتطور المستمر مدى الحياة', W / 2, 1255);

        try {
          resolve(canvas.toDataURL('image/png'));
        } catch (_) {
          resolve(null);
        }
      };

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => finishDraw(img);
      img.onerror = () => finishDraw(null);
      img.src = './icon.png';
    });
  }

  window.FLASH_CHARTS = {
    renderProgressChart,
    renderMetricsChart,
    renderSummaryCard
  };
})();
