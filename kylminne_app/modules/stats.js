import { LOCALE, PERIOD_LABELS } from './i18n.js';
import { esc } from './data.js';

export function renderStatsView(state, cats, emptyLabel) {
  if (!state) return;
  const L = state.settings.language || 'en';
  const log = state.stats?.log || [];
  const period = state._statsPeriod || 'weeks';
  const $ = s => document.querySelector(s);
  const txt = (s, v) => { const e = $(s); if (e) e.textContent = v; };

  const totalUsed = log.filter(x => x.kind === 'used').length;
  const totalWasted = log.filter(x => x.kind === 'wasted').length;
  const saveRate = (totalUsed + totalWasted) > 0
    ? Math.round(totalUsed / (totalUsed + totalWasted) * 100) + '%'
    : '—';

  txt('#statsTotalUsed', totalUsed);
  txt('#statsTotalWasted', totalWasted);
  txt('#statsSaveRate', saveRate);

  const PL = PERIOD_LABELS[L] || PERIOD_LABELS.en;
  txt('#statsEyebrow', PL.statsEyebrow);
  txt('#statsTitle', PL.stats);
  txt('#statsLead', PL.statsLead);
  txt('#statsTotalUsedLabel', PL.itemsUsed);
  txt('#statsTotalWastedLabel', PL.itemsWasted);
  txt('#statsSaveRateLabel', PL.saveRate);
  txt('#statsLegendUsed', PL.used);
  txt('#statsLegendWasted', PL.wasted);
  txt('#statsCatTitle', PL.mostWasted);
  txt('#statsCatEyebrow', PL.byCategory);
  txt('#statsPeriodWeeks', PL.weeks.split(' ').slice(0, 2).join(' '));
  txt('#statsPeriodMonths', PL.months.split(' ').slice(0, 2).join(' '));
  txt('#statsRangeLabel', period === 'weeks' ? PL.weeks : PL.months);

  const buckets = buildStatsBuckets(log, period, L);
  drawStatsChart(buckets, PL);

  const catWasted = {};
  log.filter(x => x.kind === 'wasted').forEach(x => {
    const cat = x.catKey !== undefined ? String(x.catKey) : guessCategoryFromName(x.name);
    catWasted[cat] = (catWasted[cat] || 0) + 1;
  });
  const catEntries = Object.entries(catWasted).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxCat = catEntries.length ? catEntries[0][1] : 1;
  const listEl = $('#statsCategoryList');
  if (listEl) {
    listEl.innerHTML = catEntries.length
      ? catEntries.map(([cat, count]) => `
        <div class="stats-cat-row">
          <div>
            <div class="stats-cat-name">${esc(cats[parseInt(cat, 10)] || cat)}</div>
            <div class="stats-cat-bar-wrap"><div class="stats-cat-bar" style="width:${Math.round(count / maxCat * 100)}%"></div></div>
          </div>
          <div class="stats-cat-count">${count}</div>
        </div>`).join('')
      : `<p class="shop-empty" style="margin:14px 0">${esc(emptyLabel)}</p>`;
  }
}

function guessCategoryFromName(name) {
  const n = String(name || '').toLowerCase();
  if (/vegetab|tomato|tomat|broccoli|salad|gurka|morot|paprika|lök|onion|carrot|cucumber|pepper/i.test(n)) return '0';
  if (/fruit|berry|apple|äpple|jordgubb|strawberr|citrus|banana|manzana|elma/i.test(n)) return '1';
  if (/milk|mjölk|egg|ägg|yogurt|cheese|ost|cream|grädde|dairy/i.test(n)) return '2';
  if (/drink|juice|vatten|water|öl|beer|wine|vin/i.test(n)) return '3';
  if (/sauce|ketchup|mustard|mayonnaise|dressing|sås/i.test(n)) return '4';
  if (/leftover|rest|soppa|soup|pasta/i.test(n)) return '5';
  return '6';
}

function inRange(dateStr, start, end) {
  const d = new Date(dateStr + 'T12:00:00');
  return d >= start && d < end;
}

function buildStatsBuckets(log, period, L) {
  const now = new Date();
  const buckets = [];
  const count = period === 'weeks' ? 8 : 6;
  for (let i = count - 1; i >= 0; i--) {
    let start;
    let end;
    let label;
    if (period === 'weeks') {
      end = new Date(now);
      end.setDate(now.getDate() - i * 7);
      start = new Date(end);
      start.setDate(end.getDate() - 7);
      const fmt = new Intl.DateTimeFormat(LOCALE[L] || 'en-GB', { month: 'short', day: 'numeric' });
      label = fmt.format(start);
    } else {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      start = d;
      end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      label = new Intl.DateTimeFormat(LOCALE[L] || 'en-GB', { month: 'short' }).format(d);
    }
    const used = log.filter(x => x.kind === 'used' && inRange(x.d, start, end)).length;
    const wasted = log.filter(x => x.kind === 'wasted' && inRange(x.d, start, end)).length;
    buckets.push({ label, used, wasted });
  }
  return buckets;
}

function drawStatsChart(buckets, PL) {
  const svg = document.querySelector('#statsChart');
  if (!svg) return;
  const W = svg.parentElement?.offsetWidth || 400;
  const H = 180;
  const padL = 28, padR = 8, padT = 10, padB = 34;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = buckets.length;
  const barW = Math.max(4, (chartW / n) * 0.36);
  const gap = chartW / n;
  const maxVal = Math.max(1, ...buckets.map(b => b.used + b.wasted));

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);

  let html = '';
  for (const v of [0, Math.ceil(maxVal / 2), maxVal]) {
    const y = padT + chartH - (v / maxVal) * chartH;
    html += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--line)" stroke-width="1"/>`;
    html += `<text class="chart-label" x="${padL - 4}" y="${y + 3}" text-anchor="end">${v}</text>`;
  }
  buckets.forEach((b, i) => {
    const x = padL + i * gap + gap / 2;
    const usedH = (b.used / maxVal) * chartH;
    const wastedH = (b.wasted / maxVal) * chartH;
    const usedY = padT + chartH - usedH;
    const wastedY = padT + chartH - wastedH;
    html += `<rect class="chart-bar-used" x="${x - barW - 1}" y="${usedY}" width="${barW}" height="${Math.max(2, usedH)}" rx="3"><title>${PL.used}: ${b.used}</title></rect>`;
    html += `<rect class="chart-bar-wasted" x="${x + 1}" y="${wastedY}" width="${barW}" height="${Math.max(2, wastedH)}" rx="3"><title>${PL.wasted}: ${b.wasted}</title></rect>`;
    if (i % 2 === 0 || n <= 4) {
      html += `<text class="chart-label" x="${x}" y="${H - padB + 14}" text-anchor="middle">${esc(b.label)}</text>`;
    }
  });
  svg.innerHTML = html;
}
