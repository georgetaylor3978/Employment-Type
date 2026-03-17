// ──────────────────────────────────────────────────────────────────────────
//  Employment Type Dashboard  |  app.js
// ──────────────────────────────────────────────────────────────────────────

// ── Colour palette for classes ──────────────────────────────────────────
const CLASS_COLOURS = {
  "Public sector employees":                    { main: '#6366f1', bg: 'rgba(99,102,241,0.15)' },
  "Private sector employees":                   { main: '#06b6d4', bg: 'rgba(6,182,212,0.15)'  },
  "Self-employed incorporated, with paid help":  { main: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
  "Self-employed incorporated, no paid help":    { main: '#10b981', bg: 'rgba(16,185,129,0.15)' },
  "Self-employed unincorporated, with paid help":{ main: '#f43f5e', bg: 'rgba(244,63,94,0.15)'  },
  "Self-employed unincorporated, no paid help":  { main: '#8b5cf6', bg: 'rgba(139,92,246,0.15)' },
  "Unpaid family worker":                        { main: '#ec4899', bg: 'rgba(236,72,153,0.15)'  },
};

const KPI_COLOURS = [
  '#6366f1','#06b6d4','#f59e0b','#10b981','#f43f5e','#8b5cf6','#ec4899'
];

const SHORT_LABELS = {
  "Public sector employees":                    "Public Sector",
  "Private sector employees":                   "Private Sector",
  "Self-employed incorporated, with paid help":  "SE Inc. w/ Help",
  "Self-employed incorporated, no paid help":    "SE Inc. No Help",
  "Self-employed unincorporated, with paid help":"SE Uninc. w/ Help",
  "Self-employed unincorporated, no paid help":  "SE Uninc. No Help",
  "Unpaid family worker":                        "Unpaid Family",
};

// Shared global state
let gGender = 'both';
let gYearStart = 2007;
let gYearEnd   = 2025;

// Chart registry
const charts = {};

// ── Chart.js global defaults ────────────────────────────────────────────
Chart.defaults.color = '#7c82a6';
Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';
Chart.defaults.font.family = "'Inter', sans-serif";

// ── Helpers ─────────────────────────────────────────────────────────────

function query({ classes, genders, yearStart, yearEnd }) {
  return RAW_DATA.filter(d =>
    (!classes  || classes.includes(d.class)) &&
    (!genders  || genders.includes(d.gender)) &&
    (!yearStart || d.year >= yearStart) &&
    (!yearEnd  || d.year <= yearEnd)
  );
}

function sumByYear(data, years) {
  const map = {};
  years.forEach(y => map[y] = 0);
  data.forEach(d => { if (d.year in map) map[d.year] += d.value; });
  return years.map(y => map[y]);
}

function getYears() {
  return ALL_YEARS.filter(y => y >= gYearStart && y <= gYearEnd);
}

function getGenders() {
  if (gGender === 'both') return ['Men+', 'Women+'];
  return [gGender];
}

function fmt(n) {
  if (n >= 1000) return (n / 1000).toFixed(2) + 'M';
  return n.toFixed(1) + 'K';
}

function pct(a, b) {
  if (!b) return 'N/A';
  const v = ((a - b) / b) * 100;
  return (v >= 0 ? '+' : '') + v.toFixed(1) + '%';
}

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

const tooltip = {
  backgroundColor: 'rgba(13,15,24,0.95)',
  borderColor: 'rgba(255,255,255,0.1)',
  borderWidth: 1,
  titleColor: '#e8eaf6',
  bodyColor: '#7c82a6',
  padding: 12,
  cornerRadius: 10,
};

// ── Populate controls ────────────────────────────────────────────────────

function populateYearDropdowns() {
  const startSel = document.getElementById('filter-year-start');
  const endSel   = document.getElementById('filter-year-end');
  ALL_YEARS.forEach(y => {
    startSel.innerHTML += `<option value="${y}">${y}</option>`;
    endSel.innerHTML   += `<option value="${y}">${y}</option>`;
  });
  startSel.value = gYearStart;
  endSel.value   = gYearEnd;
}

// ── KPI ─────────────────────────────────────────────────────────────────

function buildKPIs() {
  const grid = document.getElementById('kpi-grid');
  grid.innerHTML = '';
  const years  = getYears();
  const genders = getGenders();
  const latest = Math.max(...years);
  const prev   = latest - 1;

  ALL_CLASSES.forEach((cls, i) => {
    const latestVal = query({ classes:[cls], genders, yearStart:latest, yearEnd:latest })
                      .reduce((s,d) => s + d.value, 0);
    const prevVal   = query({ classes:[cls], genders, yearStart:prev,   yearEnd:prev })
                      .reduce((s,d) => s + d.value, 0);
    const delta = latestVal - prevVal;
    const deltaPct = prevVal ? (delta / prevVal * 100) : 0;

    const card = document.createElement('div');
    card.className = 'kpi-card';
    card.style.setProperty('--kpi-color', KPI_COLOURS[i]);
    card.innerHTML = `
      <div class="kpi-label">${SHORT_LABELS[cls]}</div>
      <div class="kpi-value">${fmt(latestVal)}</div>
      <div class="kpi-sub">${latest} · thousands of persons</div>
      <div class="kpi-delta ${delta >= 0 ? 'up' : 'down'}">
        ${delta >= 0 ? '▲' : '▼'} ${Math.abs(deltaPct).toFixed(1)}% vs ${prev}
      </div>`;
    grid.appendChild(card);
  });
}

// ── OVERVIEW TAB ─────────────────────────────────────────────────────────

function buildOverviewBar() {
  destroyChart('overviewBar');
  const years  = getYears();
  const genders = getGenders();
  const latest = Math.max(...years);

  const labels = ALL_CLASSES.map(c => SHORT_LABELS[c]);
  const values = ALL_CLASSES.map(cls =>
    query({ classes:[cls], genders, yearStart:latest, yearEnd:latest })
      .reduce((s,d) => s + d.value, 0)
  );
  const colours = ALL_CLASSES.map(c => CLASS_COLOURS[c].main);

  const ctx = document.getElementById('chart-overview-bar');
  charts.overviewBar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: `Persons (thousands) — ${latest}`,
        data: values,
        backgroundColor: colours.map(c => c + 'cc'),
        borderColor: colours,
        borderWidth: 2,
        borderRadius: 6,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.raw.toFixed(1)}K persons` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { callback: v => v.toLocaleString() } },
        y: { grid: { display: false } }
      }
    }
  });
}

function buildPubVsPriv() {
  destroyChart('pubVsPriv');
  const years  = getYears();
  const genders = getGenders();

  function indexed(cls) {
    const vals = years.map(yr =>
      query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0)
    );
    const base = vals[0] || 1;
    return vals.map(v => +(v / base * 100).toFixed(2));
  }

  const ctx = document.getElementById('chart-pubvspriv');
  charts.pubVsPriv = new Chart(ctx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        {
          label: 'Public Sector',
          data: indexed("Public sector employees"),
          borderColor: CLASS_COLOURS["Public sector employees"].main,
          backgroundColor: CLASS_COLOURS["Public sector employees"].bg,
          tension: 0.35, fill: true, pointRadius: 3, borderWidth: 2.5,
        },
        {
          label: 'Private Sector',
          data: indexed("Private sector employees"),
          borderColor: CLASS_COLOURS["Private sector employees"].main,
          backgroundColor: CLASS_COLOURS["Private sector employees"].bg,
          tension: 0.35, fill: true, pointRadius: 3, borderWidth: 2.5,
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 16 } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)} (index)` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { callback: v => v + '' } }
      }
    }
  });
}

function buildSelfEmploy() {
  destroyChart('selfEmploy');
  const years  = getYears();
  const genders = getGenders();
  const selfClasses = [
    "Self-employed incorporated, with paid help",
    "Self-employed incorporated, no paid help",
    "Self-employed unincorporated, with paid help",
    "Self-employed unincorporated, no paid help",
  ];

  const datasets = selfClasses.map(cls => ({
    label: SHORT_LABELS[cls],
    data: years.map(yr =>
      query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0)
    ),
    backgroundColor: CLASS_COLOURS[cls].main + 'cc',
    borderColor: CLASS_COLOURS[cls].main,
    borderWidth: 2,
    borderRadius: 4,
  }));

  const ctx = document.getElementById('chart-selfemploy');
  charts.selfEmploy = new Chart(ctx, {
    type: 'bar',
    data: { labels: years, datasets },
    options: {
      responsive: true,
      aspectRatio: 3,
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 14, font: { size: 11 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)}K` } },
      },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { callback: v => v + 'K' } }
      }
    }
  });
}

// ── TRENDS TAB ───────────────────────────────────────────────────────────

let activeTrendClasses = new Set(ALL_CLASSES);

function buildTrendToggles() {
  const container = document.getElementById('trend-toggles');
  container.innerHTML = '';
  ALL_CLASSES.forEach((cls, i) => {
    const btn = document.createElement('button');
    btn.className = `legend-toggle ${activeTrendClasses.has(cls) ? 'active' : ''}`;
    btn.innerHTML = `<span class="dot" style="background:${CLASS_COLOURS[cls].main}"></span>${SHORT_LABELS[cls]}`;
    btn.dataset.cls = cls;
    btn.addEventListener('click', () => {
      if (activeTrendClasses.has(cls)) activeTrendClasses.delete(cls);
      else activeTrendClasses.add(cls);
      btn.classList.toggle('active');
      buildTrends();
    });
    container.appendChild(btn);
  });
}

function buildTrends() {
  destroyChart('trends');
  const years  = getYears();
  const genders = getGenders();
  const active = ALL_CLASSES.filter(c => activeTrendClasses.has(c));

  const datasets = active.map(cls => ({
    label: SHORT_LABELS[cls],
    data: years.map(yr =>
      query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0)
    ),
    borderColor: CLASS_COLOURS[cls].main,
    backgroundColor: CLASS_COLOURS[cls].bg,
    tension: 0.35,
    fill: false,
    pointRadius: 3,
    borderWidth: 2.5,
  }));

  const ctx = document.getElementById('chart-trends');
  charts.trends = new Chart(ctx, {
    type: 'line',
    data: { labels: years, datasets },
    options: {
      responsive: true,
      aspectRatio: 3,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 14, font: { size: 11 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)}K` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: {
          type: 'logarithmic',
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { callback: v => v.toLocaleString() + 'K' }
        }
      }
    }
  });
}

function buildYoY() {
  destroyChart('yoy');
  const years  = getYears();
  const genders = getGenders();

  // Only main two classes for YoY for legibility
  const showClasses = ["Public sector employees", "Private sector employees"];
  const datasets = showClasses.map(cls => {
    const vals = years.map(yr =>
      query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0)
    );
    const yoy = vals.map((v, i) => i === 0 ? null : +((v - vals[i-1]) / vals[i-1] * 100).toFixed(2));
    return {
      label: SHORT_LABELS[cls],
      data: yoy,
      backgroundColor: yoy.map(v =>
        v === null ? 'transparent' : v >= 0 ? CLASS_COLOURS[cls].main + 'bb' : 'rgba(248,113,113,0.7)'
      ),
      borderColor: CLASS_COLOURS[cls].main,
      borderWidth: 1.5,
      borderRadius: 4,
    };
  });

  const ctx = document.getElementById('chart-yoy');
  charts.yoy = new Chart(ctx, {
    type: 'bar',
    data: { labels: years, datasets },
    options: {
      responsive: true,
      aspectRatio: 3.5,
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 14, font: { size: 11 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw !== null ? ctx.raw.toFixed(2) + '%' : 'N/A'}` } },
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { callback: v => v + '%' }
        }
      }
    }
  });
}

// ── GENDER TAB ───────────────────────────────────────────────────────────

function buildGenderChart(canvasId, cls) {
  destroyChart(canvasId);
  const years = getYears();

  const menData   = years.map(yr => query({ classes:[cls], genders:['Men+'],   yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0));
  const womenData = years.map(yr => query({ classes:[cls], genders:['Women+'], yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0));

  const ctx = document.getElementById(canvasId);
  charts[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        { label: 'Men+',   data: menData,   borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.15)',   tension: 0.35, fill: true, borderWidth: 2.5, pointRadius: 3 },
        { label: 'Women+', data: womenData, borderColor: '#ec4899', backgroundColor: 'rgba(236,72,153,0.15)',   tension: 0.35, fill: true, borderWidth: 2.5, pointRadius: 3 },
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 14 } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)}K` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { callback: v => v.toLocaleString() + 'K' } }
      }
    }
  });
}

function buildWomensShare() {
  destroyChart('womensShare');
  const years = getYears();

  const datasets = ALL_CLASSES.map(cls => {
    const data = years.map(yr => {
      const m = query({ classes:[cls], genders:['Men+'],   yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0);
      const w = query({ classes:[cls], genders:['Women+'], yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0);
      return m + w > 0 ? +( w / (m + w) * 100 ).toFixed(2) : null;
    });
    return {
      label: SHORT_LABELS[cls],
      data,
      borderColor: CLASS_COLOURS[cls].main,
      backgroundColor: 'transparent',
      tension: 0.35,
      borderWidth: 2,
      pointRadius: 2.5,
    };
  });

  const ctx = document.getElementById('chart-womens-share');
  charts.womensShare = new Chart(ctx, {
    type: 'line',
    data: { labels: years, datasets },
    options: {
      responsive: true,
      aspectRatio: 3,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, padding: 12, font: { size: 10 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw !== null ? ctx.raw + '%' : 'N/A'}` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          min: 0, max: 100,
          ticks: { callback: v => v + '%' }
        }
      }
    }
  });
}

// ── COMPOSITION TAB ──────────────────────────────────────────────────────

function buildDonut() {
  destroyChart('donut');
  const years  = getYears();
  const genders = getGenders();
  const latest = Math.max(...years);

  const values = ALL_CLASSES.map(cls =>
    query({ classes:[cls], genders, yearStart:latest, yearEnd:latest }).reduce((s,d) => s + d.value, 0)
  );
  const colours = ALL_CLASSES.map(c => CLASS_COLOURS[c].main);
  const labels  = ALL_CLASSES.map(c => SHORT_LABELS[c]);

  const ctx = document.getElementById('chart-donut');
  charts.donut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colours.map(c => c + 'cc'),
        borderColor: colours,
        borderWidth: 2,
        hoverOffset: 12,
      }]
    },
    options: {
      responsive: true,
      cutout: '60%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 11 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => {
          const total = ctx.dataset.data.reduce((a,b) => a + b, 0);
          return ` ${ctx.label}: ${ctx.raw.toFixed(1)}K (${(ctx.raw/total*100).toFixed(1)}%)`;
        }}},
      }
    }
  });
}

function buildStackedArea() {
  destroyChart('stackedArea');
  const years  = getYears();
  const genders = getGenders();

  const totals = years.map(yr =>
    ALL_CLASSES.reduce((s, cls) =>
      s + query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((a,d) => a + d.value, 0), 0
    )
  );

  const datasets = ALL_CLASSES.map(cls => ({
    label: SHORT_LABELS[cls],
    data: years.map((yr, i) => {
      const v = query({ classes:[cls], genders, yearStart:yr, yearEnd:yr }).reduce((s,d) => s + d.value, 0);
      return totals[i] > 0 ? +( v / totals[i] * 100 ).toFixed(2) : 0;
    }),
    borderColor: CLASS_COLOURS[cls].main,
    backgroundColor: CLASS_COLOURS[cls].bg,
    fill: true,
    tension: 0.35,
    borderWidth: 1.5,
    pointRadius: 0,
  }));

  const ctx = document.getElementById('chart-stacked-area');
  charts.stackedArea = new Chart(ctx, {
    type: 'line',
    data: { labels: years, datasets },
    options: {
      responsive: true,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 10 } } },
        tooltip: { ...tooltip, callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)}%` } },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: {
          stacked: true,
          grid: { color: 'rgba(255,255,255,0.05)' },
          min: 0, max: 100,
          ticks: { callback: v => v + '%' }
        }
      }
    }
  });
}

// ── RENDER ALL ───────────────────────────────────────────────────────────

function renderAll() {
  buildKPIs();
  // Only render charts for the active tab
  const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'overview';
  renderTab(activeTab);
}

function renderTab(tab) {
  if (tab === 'overview') {
    buildOverviewBar();
    buildPubVsPriv();
    buildSelfEmploy();
  } else if (tab === 'trends') {
    buildTrendToggles();
    buildTrends();
    buildYoY();
  } else if (tab === 'gender') {
    buildGenderChart('chart-pub-gender',  "Public sector employees");
    buildGenderChart('chart-priv-gender', "Private sector employees");
    buildWomensShare();
  } else if (tab === 'composition') {
    buildDonut();
    buildStackedArea();
  }
}

// ── TAB SWITCHING ─────────────────────────────────────────────────────────

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`panel-${btn.dataset.tab}`).classList.add('active');
      buildKPIs();
      renderTab(btn.dataset.tab);
    });
  });
}

// ── FILTER EVENTS ─────────────────────────────────────────────────────────

function initFilters() {
  document.getElementById('filter-gender').addEventListener('change', e => {
    gGender = e.target.value;
    renderAll();
  });
  document.getElementById('filter-year-start').addEventListener('change', e => {
    gYearStart = parseInt(e.target.value);
    if (gYearStart > gYearEnd) gYearEnd = gYearStart;
    document.getElementById('filter-year-end').value = gYearEnd;
    renderAll();
  });
  document.getElementById('filter-year-end').addEventListener('change', e => {
    gYearEnd = parseInt(e.target.value);
    if (gYearEnd < gYearStart) gYearStart = gYearEnd;
    document.getElementById('filter-year-start').value = gYearStart;
    renderAll();
  });
}

// ── INIT ──────────────────────────────────────────────────────────────────

function init() {
  populateYearDropdowns();
  initTabs();
  initFilters();
  renderAll();
}

document.addEventListener('DOMContentLoaded', init);
