// TERMINAL TYCOON — you, a dark room, a CRT, and money you're about to lose.
'use strict';

// ---------- stage ----------
const stage = document.getElementById('stage');
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const screenEl = document.getElementById('screen');
const termEl = document.getElementById('term');

function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${s})`;
}
addEventListener('resize', fit);
fit();

const mouse = { x: 640, y: 400 };
addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / (r.width / 1280);
  mouse.y = (e.clientY - r.top) / (r.height / 800);
});

// ---------- save ----------
const SAVE_KEY = 'tt_save';
let S = null;
function freshSave() {
  return {
    money: 42.07, heat: 0, port: {}, endings: [],
    sticks: [
      { id: 'old', label: 'OLD STICK', col: '#7a5a40', progs: ['README.TXT', 'WORM.EXE'], desk: 0 },
      { id: 'blank1', label: 'BLANK', col: '#4a4a52', progs: [], desk: 1 },
    ],
    plugged: null, bots: {}, scope: false, ramx: 0,
    ordered: [], mailRead: [], flags: {},
  };
}
function save() { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() {
  try { S = JSON.parse(localStorage.getItem(SAVE_KEY)) || freshSave(); }
  catch (e) { S = freshSave(); }
  for (const k of Object.keys(freshSave())) if (S[k] === undefined) S[k] = freshSave()[k];
}
load();
setInterval(save, 5000);

// ---------- terminal ----------
const MAXL = 17;
let lines = [];
let input = '';
let state = 'title'; // title | os | hack | confirm | ending
let confirmCb = null;
let mode = 'term'; // term | stocks | mail

function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function print(t, cls) {
  for (const piece of String(t).split('\n')) lines.push({ t: piece, c: cls || '' });
  while (lines.length > 400) lines.shift();
  render();
}
function render() {
  if (state === 'title') return;
  const shown = lines.slice(-(MAXL - 1));
  let html = shown.map((l) => `<span class="${l.c}">${esc(l.t) || ' '}</span>`).join('\n');
  if (state === 'os' || state === 'confirm')
    html += `\n<span>C:\\&gt; ${esc(input)}</span><span class="inv">&nbsp;</span>`;
  if (state === 'hack')
    html += `\n<span class="hot">${esc(input)}</span><span class="inv">&nbsp;</span>`;
  termEl.innerHTML = html;
}

// ---------- title ----------
function showTitle() {
  state = 'title';
  const n = S.endings.length;
  termEl.innerHTML =
`<span class="dim">MELONSOFT(TM) MELON-OS v3.1</span>

<span style="font-size:26px">  TERMINAL
    TYCOON</span>

<span class="dim">  "get rich. or don't."</span>


  <span class="hot">CLICK SCREEN / PRESS ANY KEY</span>

<span class="dim">  endings found: ${n}/8</span>
<span class="dim">  bal: $${S.money.toFixed(2)}</span>`;
}

function boot() {
  state = 'os';
  lines = [];
  print('MELON-OS v3.1 — 1996 MELONSOFT', 'dim');
  print('640K RAM' + (S.ramx ? ' (x' + (2 ** S.ramx) + ' DOUBLED)' : '') + ' ... OK', 'dim');
  print('C: OK' + (S.plugged ? '   F: ' + stickById(S.plugged).label : ''), 'dim');
  print('');
  print('you have MAIL. type MAIL.', 'hot');
  print('type HELP if you forgot everything again.');
  print('');
  render();
}

// ---------- stocks ----------
const TICKERS = {
  MELN: { p: 12.40, d: 0.001, n: 'MELONSOFT' },
  ROCK: { p: 1.02, d: 0, n: 'JUST ROCKS INC' },
  CHEZ: { p: 4.20, d: 0.0005, n: 'BIG CHEESE' },
  WOOF: { p: 0.13, d: 0, n: 'WOOFCOIN' },
  OILY: { p: 33.10, d: -0.0005, n: 'OILY BOYS' },
  CYBR: { p: 8.88, d: 0.002, n: 'CYBERDYNAMIX' },
};
const NEWS = [
  ['MELN', 1, 'MELONSOFT ANNOUNCES MELON-OS 4. IT IS JUST 3 AGAIN.'],
  ['ROCK', 1, 'ROCKS DECLARED "PRETTY COOL" BY LOCAL MAN.'],
  ['ROCK', -1, 'ROCK RECALL: SOME ROCKS WERE JUST DIRT.'],
  ['CHEZ', 1, 'NATION CRAVES CHEESE, EXPERTS BAFFLED.'],
  ['WOOF', 1, 'WOOFCOIN UP: A DOG LOOKED AT A CHART.'],
  ['WOOF', -1, 'WOOFCOIN DOWN: THE DOG LOOKED AWAY.'],
  ['OILY', -1, 'OILY BOYS SPILL AGAIN. "OUR BAD" SAYS CEO.'],
  ['CYBR', 1, 'CYBERDYNAMIX UNVEILS SMALLER BEEPING BOX.'],
  ['CYBR', -1, 'CYBERDYNAMIX BOX BEEPED AT WRONG GUY. LAWSUIT.'],
];
let forecast = {};
function stepStocks() {
  for (const [k, t] of Object.entries(TICKERS)) {
    const f = forecast[k] || 0;
    t.p = Math.max(0.01, t.p * (1 + t.d + f * 0.004 + (Math.random() - 0.5) * 0.03));
  }
}
setInterval(() => {
  stepStocks();
  if (Math.random() < 0.06) {
    const ev = NEWS[(Math.random() * NEWS.length) | 0];
    forecast[ev[0]] = ev[1] * (2 + Math.random() * 3);
    if (mode === 'stocks' || Math.random() < 0.4) print('* ' + ev[2], 'dim');
  }
  for (const k of Object.keys(forecast)) forecast[k] *= 0.9;
  if (mode === 'stocks') drawStocks();
}, 1600);

function drawStocks() {
  lines = lines.filter((l) => !l.stock);
  const rows = [{ t: ' TICK   PRICE      YOU' + (S.scope ? '   SCOPE' : ''), c: 'dim', stock: 1 }];
  for (const [k, t] of Object.entries(TICKERS)) {
    const own = S.port[k] || 0;
    const sc = S.scope ? ((forecast[k] || 0) > 0.5 ? '  ▲' : (forecast[k] || 0) < -0.5 ? '  ▼' : '  -') : '';
    rows.push({ t: ` ${k}  $${t.p.toFixed(2).padStart(7)}  ${own ? own + 'x' : '-'}${sc}`, c: '', stock: 1 });
  }
  rows.push({ t: ` bal $${S.money.toFixed(2)} · BUY/SELL <tick> <n> · X to exit`, c: 'hot', stock: 1 });
  lines = lines.concat(rows);
  render();
}

// ---------- mail ----------
const MAIL = [
  ['mom', 'dinner is in the fridge. why is it so dark in there. love mom'],
  ['melonsoft', 'WELCOME TO MELON-OS. please do not type FORMAT C:. last guy did.'],
  ['xXtradegodXx', 'yo. heard u want the GOOD software. type STORE. first stick is basically free.'],
  ['unknown', 'stop digging.'],
];
function mailCmd() {
  mode = 'mail';
  print('--- INBOX ---', 'hot');
  MAIL.forEach((m, i) => {
    if (i === 3 && !S.flags.deepDig) return;
    print(` [${i + 1}] ${S.mailRead.includes(i) ? '  ' : '**'} FROM: ${m[0]}`);
  });
  print('READ <n> · X to exit', 'dim');
}

// ---------- store ----------
const STORE = [
  ['TRADEBOT', 25, 'TRADEBOT.EXE — trades so you dont have to. mostly.'],
  ['STOCKSCOPE', 40, 'STOCKSCOPE — arrows that know tomorrow. sometimes.'],
  ['RAMDOUBLER', 15, 'RAM DOUBLER — doubles your RAM. legally distinct from a scam.'],
  ['MYSTERY', 5, 'MYSTERY STICK — could be anything. probably fine.'],
  ['BLANK', 2, 'BLANK STICK — for BURNing backups.'],
];
function storeCmd() {
  print('--- STICKMART (tm) --- ships in ~1 min', 'hot');
  for (const [id, price, desc] of STORE) print(` ${id.padEnd(11)} $${price}  ${desc}`);
  print('ORDER <name>', 'dim');
}
function orderCmd(name) {
  const item = STORE.find(([id]) => id === name);
  if (!item) return print('stickmart does not sell that.', 'bad');
  if (S.money < item[1]) return print('insufficient funds. classic you.', 'bad');
  S.money -= item[1];
  S.ordered.push({ id: item[0], at: Date.now() + 45000 + Math.random() * 30000 });
  print(`ordered ${item[0]}. it ships... eventually. (-$${item[1]})`);
  save();
}
let stickN = 2;
function deliver(id) {
  let progs = [], label = id, col = '#40707a';
  if (id === 'TRADEBOT') { progs = ['TRADEBOT.EXE']; col = '#40707a'; }
  else if (id === 'STOCKSCOPE') { progs = ['SCOPE.EXE']; col = '#707a40'; }
  else if (id === 'RAMDOUBLER') { progs = ['RAMDOUBLE.EXE']; col = '#7a4040'; }
  else if (id === 'BLANK') { progs = []; label = 'BLANK'; col = '#4a4a52'; }
  else if (id === 'MYSTERY') {
    label = '???'; col = '#5a407a';
    const r = Math.random();
    progs = r < 0.4 ? ['CASH.TXT'] : r < 0.75 ? ['RAIN.EXE'] : ['VOID.EXE'];
  }
  S.sticks.push({ id: 'st' + (stickN++) + Date.now() % 1000, label, col, progs, desk: S.sticks.length % 5 });
  print('*thud* ... something slid under the door.', 'hot');
  print('a stick labeled "' + label + '" is on your desk now.', 'dim');
  save();
}
setInterval(() => {
  for (let i = S.ordered.length - 1; i >= 0; i--) {
    if (Date.now() > S.ordered[i].at) { deliver(S.ordered[i].id); S.ordered.splice(i, 1); }
  }
}, 2000);

// ---------- sticks / drives ----------
function stickById(id) { return S.sticks.find((s) => s.id === id); }
function plugStick(st) {
  S.plugged = st.id;
  print('F: mounted — ' + st.label, 'hot');
  save();
}
function progList() {
  const base = ['OS.SYS', 'MAIL.EXE', 'STOCKS.EXE', 'STORE.EXE', 'BURN.EXE', 'HACK.EXE'];
  const f = S.plugged ? stickById(S.plugged).progs : [];
  return { base, f };
}

// ---------- hack (the movies were right) ----------
const TARGETS = {
  SCHOOL: { pay: 40, heat: 6, bar: 16, line: 'changing all grades to B-. inconspicuous.' },
  BANK: { pay: 250, heat: 25, bar: 26, line: 'routing $ through 6 proxies and a toaster.' },
  NASDAQ: { pay: 900, heat: 45, bar: 36, line: 'injecting vibes directly into the market.' },
  GIBSON: { pay: 5000, heat: 80, bar: 50, line: 'hacking the gibson. THE gibson.' },
};
let hack = null;
function startHack(name) {
  const t = TARGETS[name];
  if (!t) return print('unknown target. try SCHOOL / BANK / NASDAQ / GIBSON', 'bad');
  hack = { t, name, n: 0, until: Date.now() + 6000 };
  state = 'hack';
  input = '';
  print('CONNECTING TO ' + name + '...', 'hot');
  print('MASH KEYS TO BYPASS THE FIREWALL. GO GO GO', 'hot');
  render();
}
function hackKey() {
  if (!hack) return;
  hack.n++;
  input = 'BYPASSING [' + '▓'.repeat(Math.min(20, (hack.n / hack.t.bar * 20) | 0)).padEnd(20, '░') + ']';
  render();
}
setInterval(() => {
  if (state !== 'hack' || !hack) return;
  if (hack.n >= hack.t.bar) {
    print('SPOOFING IP... ENHANCING... I\'M IN.', 'hot');
    print(hack.t.line, 'dim');
    print('+$' + hack.t.pay + '   [TRACE +' + hack.t.heat + '%]', 'hot');
    S.money += hack.t.pay; addHeat(hack.t.heat);
    hack = null; state = 'os'; input = ''; render(); save();
  } else if (Date.now() > hack.until) {
    print('CONNECTION LOST. they noticed. [TRACE +' + Math.ceil(hack.t.heat / 2) + '%]', 'bad');
    addHeat(Math.ceil(hack.t.heat / 2));
    hack = null; state = 'os'; input = ''; render();
  }
}, 120);

function addHeat(n) {
  S.heat = Math.max(0, S.heat + n);
  if (S.heat >= 60 && !S.flags.heatWarn) { S.flags.heatWarn = true; print('new mail from: unknown', 'bad'); S.flags.deepDig = true; }
  if (S.heat >= 100) ending('TRACED');
}
setInterval(() => { S.heat = Math.max(0, S.heat - 1); if (S.money < -800 && state === 'os') ending('REPO'); }, 6000);

// ---------- bots ----------
setInterval(() => {
  if (!S.bots.trade || state !== 'os') return;
  const ks = Object.keys(TICKERS);
  const k = ks[(Math.random() * ks.length) | 0];
  const t = TICKERS[k];
  if (Math.random() < 0.55 + (forecast[k] > 0.5 ? 0.2 : 0)) {
    if (S.money > t.p) { S.money -= t.p; S.port[k] = (S.port[k] || 0) + 1; print('[TRADEBOT] bought 1 ' + k + '. trust me.', 'dim'); }
  } else if (S.port[k] > 0) { S.port[k]--; S.money += t.p; print('[TRADEBOT] sold 1 ' + k + '. also trust me.', 'dim'); }
}, 9000);

// ---------- endings ----------
const ENDINGS = {
  TRACED: { title: 'THEY FOUND YOU', sub: 'the vans were already outside.' },
  VOID: { title: 'YOU RAN IT ANYWAY', sub: 'it was never software.' },
  FORMAT: { title: 'CLEAN DISK', sub: 'you deleted the only place you existed.' },
  REPO: { title: 'MARGIN CALL', sub: 'they take the desk first. then the dark.' },
};
const roomFX = { headlights: 0, eyes: 0, blackout: 0, shake: 0 };
let endTimer = [];
function ending(id) {
  if (state === 'ending') return;
  state = 'ending';
  const seq = {
    TRACED: [
      [0, () => { print(''); print('...', 'bad'); }],
      [900, () => { roomFX.headlights = 1; print('lights. through the curtains.', 'bad'); }],
      [2400, () => { roomFX.shake = 8; print('KNOCK KNOCK KNOCK', 'bad'); }],
      [3600, () => { print('OPEN UP.', 'bad'); }],
      [4800, () => { roomFX.blackout = 1; }],
      [5600, () => showEndCard(id)],
    ],
    VOID: [
      [0, () => print('VOID.EXE running.', 'bad')],
      [1000, () => { print('VOID.EXE is not stopping.', 'bad'); roomFX.shake = 3; }],
      [2200, () => { roomFX.eyes = 1; print('it is very quiet behind you.', 'bad'); }],
      [4200, () => { roomFX.blackout = 1; }],
      [5000, () => showEndCard(id)],
    ],
    FORMAT: [
      [0, () => print('FORMATTING C: ... please. wait.', 'bad')],
      [1400, () => print('deleting STOCKS.EXE... deleting MAIL.EXE...', 'dim')],
      [2600, () => print('deleting you.sys', 'bad')],
      [3800, () => { roomFX.blackout = 1; }],
      [4600, () => showEndCard(id)],
    ],
    REPO: [
      [0, () => print('the phone would be ringing. if you still had one.', 'bad')],
      [1500, () => { roomFX.shake = 5; print('*thud* *thud* — that is not a package.', 'bad'); }],
      [3200, () => { roomFX.blackout = 1; }],
      [4000, () => showEndCard(id)],
    ],
  }[id];
  for (const [d, fn] of seq) endTimer.push(setTimeout(fn, d));
  function showEndCard(id2) {
    if (!S.endings.includes(id2)) S.endings.push(id2);
    S.money = Math.max(20, S.money * 0.5);
    S.heat = 0;
    save();
    document.getElementById('endTitle').textContent = ENDINGS[id2].title;
    document.getElementById('endSub').textContent = ENDINGS[id2].sub + '   ·   ENDING ' + S.endings.length + '/8';
    document.getElementById('ending').style.display = 'flex';
  }
}
document.getElementById('ending').addEventListener('click', () => location.reload());

// ---------- commands ----------
function exec(raw) {
  const line = raw.trim();
  if (!line) return;
  print('C:\\> ' + line, 'dim');
  const [cmd, ...args] = line.toUpperCase().split(/\s+/);
  const A = args.join(' ');

  if (state === 'confirm') { state = 'os'; const cb = confirmCb; confirmCb = null; cb(cmd === 'Y' || cmd === 'YES'); return; }

  if (mode === 'stocks' && cmd === 'X') { mode = 'term'; lines = lines.filter((l) => !l.stock); print('closed the ticker. probably wise.'); return; }
  if (mode === 'mail' && cmd === 'X') { mode = 'term'; return; }
  if (mode === 'mail' && cmd === 'READ') {
    const i = parseInt(args[0]) - 1;
    if (MAIL[i]) { print('FROM: ' + MAIL[i][0], 'hot'); print(MAIL[i][1]); if (!S.mailRead.includes(i)) S.mailRead.push(i); }
    return;
  }

  switch (cmd) {
    case 'HELP':
      print('MAIL STOCKS BUY SELL PF STORE ORDER LS RUN BURN HACK BAL EJECT CLEAR EXIT');
      print('and whatever else you can think of. careful with that.', 'dim');
      break;
    case 'CLEAR': lines = []; break;
    case 'BAL': case 'MONEY': print('$' + S.money.toFixed(2) + '   trace: ' + S.heat + '%'); break;
    case 'LS': case 'DIR': {
      const { base, f } = progList();
      print('C:\\  ' + base.join('  '));
      if (S.plugged) print('F:\\  ' + (f.length ? f.join('  ') : '(empty)'));
      else print('F:\\  (no stick. click one on your desk.)', 'dim');
      break;
    }
    case 'MAIL': mailCmd(); break;
    case 'STOCKS': mode = 'stocks'; drawStocks(); break;
    case 'BUY': case 'SELL': {
      const t = TICKERS[args[0]];
      const n = Math.max(1, parseInt(args[1]) || 1);
      if (!t) { print('no such ticker.', 'bad'); break; }
      if (cmd === 'BUY') {
        const cost = t.p * n;
        if (S.money < cost) { print('you cannot afford ' + n + '. you know this.', 'bad'); break; }
        S.money -= cost; S.port[args[0]] = (S.port[args[0]] || 0) + n;
        print('bought ' + n + ' ' + args[0] + ' @ $' + t.p.toFixed(2));
      } else {
        if ((S.port[args[0]] || 0) < n) { print('you do not own that many.', 'bad'); break; }
        S.port[args[0]] -= n; S.money += t.p * n;
        print('sold ' + n + ' ' + args[0] + ' @ $' + t.p.toFixed(2));
      }
      if (mode === 'stocks') drawStocks();
      save();
      break;
    }
    case 'PF': case 'PORTFOLIO': {
      const rows = Object.entries(S.port).filter(([, n]) => n > 0);
      if (!rows.length) { print('you own nothing. very zen.'); break; }
      for (const [k, n] of rows) print(' ' + k + ' x' + n + '  ($' + (TICKERS[k].p * n).toFixed(2) + ')');
      break;
    }
    case 'STORE': storeCmd(); break;
    case 'ORDER': orderCmd(args[0] || ''); break;
    case 'EJECT': if (S.plugged) { print('F: ejected.'); S.plugged = null; save(); } else print('nothing plugged in.'); break;
    case 'BURN': {
      if (!args[0]) { print('BURN <program> — copies it onto a plugged BLANK.', 'dim'); break; }
      const st = S.plugged && stickById(S.plugged);
      if (!st) { print('plug in a BLANK stick first.', 'bad'); break; }
      if (st.progs.length) { print('that stick is not blank.', 'bad'); break; }
      const all = ['TRADEBOT.EXE', 'SCOPE.EXE', 'RAMDOUBLE.EXE', 'RAIN.EXE'];
      const found = S.sticks.some((s) => s.progs.includes(args[0])) || S.bots.trade && args[0] === 'TRADEBOT.EXE';
      if (!all.includes(args[0]) || !found) { print('you do not have that program.', 'bad'); break; }
      st.progs.push(args[0]); st.label = 'COPY OF ' + args[0].replace('.EXE', '');
      print('burned. piracy is a crime. anyway.', 'hot');
      save();
      break;
    }
    case 'RUN': runProg(args[0] || ''); break;
    case 'CAT': case 'READ': runProg(args[0] || '', true); break;
    case 'HACK': startHack(args[0] || ''); break;
    case 'FORMAT':
      if (args[0] === 'C:' || args[0] === 'C') {
        print('FORMAT C: — this deletes EVERYTHING. even you. (Y/N)', 'bad');
        state = 'confirm';
        confirmCb = (yes) => { if (yes) ending('FORMAT'); else print('good call.'); };
      } else print('format what?');
      break;
    case 'ENDINGS': print('endings found: ' + S.endings.length + '/8'); break;
    case 'EXIT': showTitle(); break;
    default:
      print('bad command. or is it the commands that are bad? no. it is you.', 'dim');
  }
}

function runProg(name, reading) {
  const { f } = progList();
  const have = (p) => f.includes(p);
  switch (name) {
    case 'README.TXT':
      print('"to whoever finds this stick: the market is a lie', 'dim');
      print(' but it is OUR lie. — previous owner"', 'dim');
      break;
    case 'CASH.TXT': {
      const st = stickById(S.plugged);
      if (!have('CASH.TXT')) { print('not found. plug the stick in.', 'bad'); break; }
      const amt = 50 + Math.random() * 450;
      print('inside: routing numbers. you know a guy. +$' + amt.toFixed(2), 'hot');
      S.money += amt;
      st.progs = st.progs.filter((p) => p !== 'CASH.TXT');
      save();
      break;
    }
    case 'WORM.EXE':
      if (!have('WORM.EXE')) { print('not found.', 'bad'); break; }
      print('~~~~~~~~o  the worm says hi. the worm knows nothing about money.');
      break;
    case 'RAIN.EXE':
      if (!have('RAIN.EXE')) { print('not found.', 'bad'); break; }
      print('01001101 10110 01 0110 111 0110 10 1101', 'hot');
      print('very cool. zero dollars earned.', 'dim');
      break;
    case 'TRADEBOT.EXE':
      if (!have('TRADEBOT.EXE')) { print('not found. plug the stick in.', 'bad'); break; }
      S.bots.trade = !S.bots.trade;
      print('[TRADEBOT] ' + (S.bots.trade ? 'online. hello. i love money.' : 'offline. goodbye.'), 'hot');
      save();
      break;
    case 'SCOPE.EXE':
      if (!have('SCOPE.EXE')) { print('not found. plug the stick in.', 'bad'); break; }
      S.scope = true;
      print('STOCKSCOPE calibrated. the arrows see... something.', 'hot');
      save();
      break;
    case 'RAMDOUBLE.EXE':
      if (!have('RAMDOUBLE.EXE')) { print('not found.', 'bad'); break; }
      S.ramx++;
      print('RAM ' + (S.ramx > 1 ? 'RE-' : '') + 'DOUBLED. you can feel it. right?', 'hot');
      save();
      break;
    case 'VOID.EXE':
      if (!have('VOID.EXE')) { print('not found.', 'bad'); break; }
      ending('VOID');
      break;
    case 'MAIL.EXE': mailCmd(); break;
    case 'STOCKS.EXE': mode = 'stocks'; drawStocks(); break;
    case 'STORE.EXE': storeCmd(); break;
    case 'HACK.EXE': print('HACK <target>. you have seen the movies.', 'dim'); break;
    case 'OS.SYS': print('that is me. do not run me. i am already running.', 'dim'); break;
    default: print(reading ? 'cannot read that.' : 'no such program. LS to look.', 'bad');
  }
}

// ---------- input ----------
addEventListener('keydown', (e) => {
  if (state === 'title') { boot(); e.preventDefault(); return; }
  if (state === 'ending') return;
  if (state === 'hack') { hackKey(); e.preventDefault(); return; }
  if (e.key === 'Enter') { const l = input; input = ''; exec(l); render(); }
  else if (e.key === 'Backspace') { input = input.slice(0, -1); render(); }
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { if (input.length < 46) input += e.key; render(); }
  if ([' ', 'Backspace'].includes(e.key)) e.preventDefault();
});
screenEl.addEventListener('pointerdown', () => { if (state === 'title') boot(); });

// ---------- the room ----------
const DESK_SPOTS = [[150, 668], [235, 690], [1065, 672], [1130, 695], [990, 700]];
let hoverObj = null;

function deskSticks() {
  return S.sticks.filter((s) => s.id !== S.plugged);
}

cv.addEventListener('pointerdown', () => {
  if (state === 'title') { boot(); return; }
  if (state !== 'os') return;
  if (hoverObj && hoverObj.stick) { plugStick(hoverObj.stick); render(); }
  else if (hoverObj === 'piggy' && !S.flags.piggy) {
    S.flags.piggy = true; S.money += 0.63;
    print('you shake the piggy bank. $0.63. wealth.', 'dim'); save();
  } else if (hoverObj === 'mug') print('the coffee is cold. it has been cold for weeks.', 'dim');
  else if (hoverObj === 'note') print('sticky note: "buy low. sell high. — me, to me"', 'dim');
});

function drawRoom() {
  const ox = (mouse.x - 640) / 640, oy = (mouse.y - 400) / 400;
  const P = (f) => [ox * f, oy * f * 0.5];
  ctx.clearRect(0, 0, 1280, 800);
  const shake = roomFX.shake > 0 ? (Math.random() - 0.5) * roomFX.shake : 0;
  ctx.save();
  ctx.translate(shake, shake * 0.6);

  // wall
  let [px, py] = P(8);
  ctx.fillStyle = '#141219';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#17141d';
  ctx.fillRect(px - 20, py - 20, 1320, 620);

  // posters
  [px, py] = P(12);
  ctx.fillStyle = '#1d1a24';
  ctx.fillRect(90 + px, 90 + py, 150, 200);
  ctx.fillRect(280 + px, 130 + py, 100, 130);
  ctx.fillStyle = '#2a2433';
  ctx.font = '13px Pixel, monospace';
  ctx.fillText('HACK THE', 120 + px, 170 + py);
  ctx.fillText('PLANET', 128 + px, 190 + py);

  // blackout curtains (always closed)
  ctx.fillStyle = '#191623';
  ctx.fillRect(940 + px, 40 + py, 320, 500);
  ctx.fillStyle = '#1e1a2a';
  for (let i = 0; i < 6; i++) ctx.fillRect(950 + i * 52 + px, 40 + py, 22, 500);
  ctx.fillStyle = '#343b57';
  ctx.fillRect(1252 + px, 60 + py, 3, 440); // the one slit of night the curtains lose
  if (roomFX.headlights) {
    const t = (Date.now() % 2200) / 2200;
    ctx.fillStyle = 'rgba(200,190,140,0.16)';
    ctx.fillRect(940 + px + t * 320, 60 + py, 60, 460);
  }
  if (roomFX.eyes) {
    ctx.fillStyle = '#8a2a2a';
    ctx.fillRect(1060 + px, 250 + py, 7, 7);
    ctx.fillRect(1090 + px, 252 + py, 7, 7);
  }

  // desk
  [px, py] = P(34);
  ctx.fillStyle = '#221a10';
  ctx.fillRect(-20 + px, 590 + py, 1320, 220);
  ctx.fillStyle = '#2c2216';
  ctx.fillRect(-20 + px, 590 + py, 1320, 26);

  // tower
  [px, py] = P(30);
  ctx.fillStyle = '#332f28';
  ctx.fillRect(950 + px, 400 + py, 96, 196);
  ctx.fillStyle = '#262320';
  ctx.fillRect(958 + px, 412 + py, 80, 10);
  ctx.fillRect(958 + px, 428 + py, 80, 10);
  ctx.fillStyle = S.plugged ? '#59c96a' : '#3a3630';
  ctx.fillRect(962 + px, 460 + py, 14, 8); // usb port glows when fed
  ctx.fillStyle = '#7a4040';
  ctx.fillRect(1024 + px, 578 + py, 6, 6); // power led

  // monitor
  [px, py] = P(26);
  ctx.fillStyle = '#3b372e';
  ctx.fillRect(372 + px, 128 + py, 534, 412);
  ctx.fillStyle = '#2c2922';
  ctx.fillRect(372 + px, 128 + py, 534, 12);
  ctx.fillRect(560 + px, 540 + py, 160, 34);
  ctx.fillRect(500 + px, 574 + py, 280, 16);
  // screen div follows
  screenEl.style.transform = `translate(${px}px, ${py}px)`;

  // clutter
  [px, py] = P(40);
  hoverObj = null;
  // mug
  ctx.fillStyle = '#3a4452';
  ctx.fillRect(300 + px, 630 + py, 44, 52);
  ctx.fillRect(344 + px, 640 + py, 12, 26);
  if (hit(300 + px, 630 + py, 56, 52)) hoverObj = 'mug';
  // sticky note on monitor bezel
  ctx.fillStyle = '#6a6440';
  ctx.fillRect(388 + P(26)[0], 480 + P(26)[1], 40, 40);
  if (hit(388 + P(26)[0], 480 + P(26)[1], 40, 40)) hoverObj = 'note';
  // piggy
  ctx.fillStyle = S.flags.piggy ? '#4a3a42' : '#6a4a56';
  ctx.beginPath();
  ctx.ellipse(120 + px, 660 + py, 34, 24, 0, 0, 7);
  ctx.fill();
  ctx.fillRect(100 + px, 678 + py, 8, 12);
  ctx.fillRect(132 + px, 678 + py, 8, 12);
  if (hit(86 + px, 636 + py, 68, 54)) hoverObj = 'piggy';
  // pizza box
  ctx.fillStyle = '#2e2416';
  ctx.fillRect(680 + px, 640 + py, 150, 22);
  ctx.fillRect(690 + px, 628 + py, 130, 14);

  // sticks on the desk
  const ds = deskSticks();
  for (let i = 0; i < ds.length; i++) {
    const st = ds[i];
    const spot = DESK_SPOTS[st.desk % DESK_SPOTS.length];
    const sx = spot[0] + px, sy = spot[1] + py + (i % 2) * 6;
    const hov = hit(sx - 6, sy - 8, 66, 30);
    if (hov) hoverObj = { stick: st };
    ctx.fillStyle = '#8a8a92';
    ctx.fillRect(sx, sy + (hov ? -4 : 0), 14, 14);
    ctx.fillStyle = st.col;
    ctx.fillRect(sx + 14, sy + (hov ? -4 : 0) - 2, 40, 18);
    if (hov) {
      ctx.fillStyle = '#c9d0b0';
      ctx.font = '12px Pixel, monospace';
      ctx.fillText(st.label + ' — click to plug in', sx - 30, sy - 14);
    }
  }

  // CRT glow — the only light you own
  const gx = 639 + P(26)[0], gy = 334 + P(26)[1];
  const flicker = 0.11 + Math.sin(Date.now() * 0.02) * 0.012 + (Math.random() < 0.02 ? 0.03 : 0);
  const grad = ctx.createRadialGradient(gx, gy, 60, gx, gy, 620);
  grad.addColorStop(0, `rgba(110,220,140,${flicker})`);
  grad.addColorStop(1, 'rgba(110,220,140,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);

  // vignette
  const vg = ctx.createRadialGradient(640, 400, 320, 640, 400, 780);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 800);

  if (roomFX.blackout) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 800);
    screenEl.style.opacity = '0';
  }
  ctx.restore();
  cv.style.cursor = hoverObj ? 'pointer' : 'default';
}

function hit(x, y, w, h) {
  return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
}

function frame() {
  drawRoom();
  requestAnimationFrame(frame);
}
showTitle();
frame();
