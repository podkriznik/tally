// Weakest spots: the situations you miss most, from the stats in state.js, as a compact list whose entries open on
// click. Under the table or in the side panel (stage() in common.js), in both the table and the drill.
import { basic, devMatches, INS_IDX, handFor } from '../engine.js';
import { S, app, ST, INS_KEY } from '../state.js';
import { reason } from './charts.js';
import { upName, actPill, idxRule, idxSpotWhy, tone, resetBtn } from './common.js';

const open = new Set(); // stats keys of the opened entries

/** One situation, rebuilt from its stats key (keyFor in state.js), e.g. 'H16|10', 'S18*|9' (3+ cards: no
 *  double / split / surrender), 'P8|11', '…|i' (an index situation).
 *  play: the correct basic play; why: the Strategy tab's reason; idx: the index rule for the spot, or ''. */
function spot(k) {
  if (k === INS_KEY) {
    return { name: 'Insurance vs A', play: '<b>decline</b>.', labelled: true,
      why: 'Insurance is a side bet that the hole card is a 10, and it loses more often than its 2:1 payout makes up for.',
      idx: `With the count: <b>take it at TC ≥ +${INS_IDX}</b>. With that many 10s left, the bet wins often enough to pay.` };
  }
  const [h, u] = k.split('|'), up = +u, kind = h[0], n = +h.slice(1).replace('*', ''), multi = h.includes('*');
  const cards = kind === 'P' ? [n, n] : kind === 'S' ? (n - 11 >= 2 ? [11, n - 11] : [11, 11]) : handFor(n);
  const o = multi ? { canDouble: false, canSplit: false, canSurrender: false } : { canDouble: true, canSplit: kind === 'P', canSurrender: S.sur };
  const a = basic(cards, up, S, o), m = devMatches(cards, up, S, o); // index lines are labelled, so always shown
  const name = (kind === 'P' ? 'Pair of ' + (n === 11 ? 'aces' : n + 's') : (kind === 'S' ? 'Soft ' : 'Hard ') + n) + (multi ? ' (3+ cards)' : '');
  return { name: `${name} vs ${upName(up)}`, play: actPill(a), labelled: m.length > 0, why: reason(kind.toLowerCase(), n, up, a),
    idx: m.length ? `With the count: ${idxRule(m)}. ${idxSpotWhy(m)}` : '' };
}

/** The play stays hidden until you open the entry: the list is next to the hand you're being asked about. */
function spotHTML(k, v) {
  const right = v.n - v.m, on = open.has(k), s = spot(k);
  return `<div class="spot"><button data-a="spot:${k}" aria-expanded="${on}"><b>${s.name}</b>` +
    `<span${tone.pct(right, v.n)} title="${right} of ${v.n} right">${right}/${v.n}</span></button>` +
    (on ? `<div class="sp-play">${s.labelled ? 'Basic strategy: ' : ''}${s.play} ${s.why}</div>${s.idx ? `<div class="sp-idx">${s.idx}</div>` : ''}` : '') + '</div>';
}

/** The panel. idx: only index spots and insurance (the drill's Index plays mode). */
export function weakHTML(idx = false) {
  // Every situation you've missed at least once, worst first. The miss rate is smoothed ((m + .5) / (n + 1)),
  // so one miss in one try doesn't outrank 4 misses in 5; ties go to the one with more misses.
  const rate = v => (v.m + 0.5) / (v.n + 1);
  const weak = Object.entries(ST).filter(([k, v]) => v.m > 0 && (!idx || k.endsWith('|i')))
    .sort((a, b) => rate(b[1]) - rate(a[1]) || b[1].m - a[1].m).slice(0, 8);
  const none = `<p class="muted">${idx ? 'Index plays you miss show up here.' : 'Mistakes from the drill and the table show up here.'}</p>`;
  const list = weak.length ? `<div class="spots">${weak.map(([k, v]) => spotHTML(k, v)).join('')}</div>` : none;
  return `<div class="panel weak"><h3>Weakest ${idx ? 'index spots' : 'spots'}</h3>${list}` +
    `<div class="btns">${resetBtn('resetstats', 'Hold to reset')}<span>Clears every situation's record</span></div></div>`;
}

export const actions = {
  spot: k => { if (!open.delete(k)) open.add(k); app.render(); },
};
