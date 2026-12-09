"use strict";

/* ---------- Model (mirrors the Java classes) ---------- */
class StockHolding {
  constructor(symbol, name, qty, buyPrice, currentPrice = buyPrice, history = null) {
    this.symbol = symbol.toUpperCase();
    this.name = name;
    this.qty = qty;
    this.buyPrice = buyPrice;
    this.currentPrice = currentPrice;
    this.history = history || [currentPrice];
    this.lastMove = 0;
  }
  getInvested()    { return this.qty * this.buyPrice; }
  getMarketValue() { return this.qty * this.currentPrice; }
  getProfitLoss()  { return this.getMarketValue() - this.getInvested(); }
  getReturnPct()   { return (this.getProfitLoss() / this.getInvested()) * 100; }

  // One simulated market tick: small random move, never below ₹1.
  tick() {
    const change = (Math.random() - 0.5) * 0.024;
    const next = Math.max(1, +(this.currentPrice * (1 + change)).toFixed(2));
    this.lastMove = next - this.currentPrice;
    this.currentPrice = next;
    this.history.push(next);
    if (this.history.length > 30) this.history.shift();
  }
}

class Portfolio {
  constructor() { this.holdings = []; }
  add(h)        { this.holdings.push(h); }
  remove(sym)   { this.holdings = this.holdings.filter(h => h.symbol !== sym); }
  has(sym)      { return this.holdings.some(h => h.symbol === sym); }
  tickAll()     { this.holdings.forEach(h => h.tick()); }
  sorted(cmp)   { return [...this.holdings].sort(cmp); }   // like list.sort(comparator)
  totals() {
    const invested = this.holdings.reduce((s, h) => s + h.getInvested(), 0);
    const value = this.holdings.reduce((s, h) => s + h.getMarketValue(), 0);
    return { invested, value, pnl: value - invested, pct: invested ? ((value - invested) / invested) * 100 : 0 };
  }
}

/* ---------- Comparators ---------- */
const Comparators = {
  pnlDesc:    (a, b) => b.getProfitLoss() - a.getProfitLoss(),
  pnlAsc:     (a, b) => a.getProfitLoss() - b.getProfitLoss(),
  pctDesc:    (a, b) => b.getReturnPct() - a.getReturnPct(),
  valueDesc:  (a, b) => b.getMarketValue() - a.getMarketValue(),
  symbolAsc:  (a, b) => a.symbol.localeCompare(b.symbol)
};

/* ---------- State ---------- */
const KEY = "vspt.portfolio.v1";
const SAMPLE = [
  ["RELIANCE", "Reliance Industries", 25, 2450.0, 2510.4],
  ["TCS", "Tata Consultancy Services", 12, 3680.0, 3590.2],
  ["INFY", "Infosys Ltd", 30, 1520.0, 1585.6],
  ["HDFCBANK", "HDFC Bank", 40, 1640.0, 1612.3],
  ["ITC", "ITC Ltd", 100, 410.0, 438.9],
  ["TATAMOTORS", "Tata Motors", 60, 780.0, 742.5],
  ["ICICIBANK", "ICICI Bank", 35, 1050.0, 1118.7],
  ["SBIN", "State Bank of India", 80, 640.0, 629.4]
];
const portfolio = new Portfolio();
let sortKey = "pnlDesc", timer = null, running = true;

function loadSample() {
  portfolio.holdings = SAMPLE.map(s => new StockHolding(...s));
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) {
      portfolio.holdings = saved.map(o => new StockHolding(o.symbol, o.name, o.qty, o.buyPrice, o.currentPrice, o.history));
      return;
    }
  } catch (e) { /* ignore corrupted or blocked storage */ }
  loadSample();
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(portfolio.holdings.map(h => ({
      symbol: h.symbol, name: h.name, qty: h.qty, buyPrice: h.buyPrice, currentPrice: h.currentPrice, history: h.history
    }))));
  } catch (e) { /* storage unavailable */ }
}

/* ---------- Formatting ---------- */
const $ = id => document.getElementById(id);
const inr = n => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = n => (n >= 0 ? "+" : "−") + inr(Math.abs(n));
const pct = n => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(2) + "%";
const cls = n => (n >= 0 ? "up" : "down");
const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function spark(h) {
  const d = h.history, w = 90, ht = 28;
  if (d.length < 2) return `<svg class="spark" aria-hidden="true"></svg>`;
  const min = Math.min(...d), max = Math.max(...d), range = max - min || 1;
  const pts = d.map((v, i) => `${(i / (d.length - 1) * w).toFixed(1)},${(ht - 3 - ((v - min) / range) * (ht - 6)).toFixed(1)}`).join(" ");
  const color = h.currentPrice >= h.buyPrice ? "#0A8F63" : "#D23C4B";
  return `<svg class="spark" viewBox="0 0 ${w} ${ht}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/* ---------- Render ---------- */
function render() {
  const list = portfolio.sorted(Comparators[sortKey]);
  const maxAbs = Math.max(1, ...list.map(h => Math.abs(h.getProfitLoss())));
  $("empty").hidden = list.length > 0;

  $("rows").innerHTML = list.map((h, i) => {
    const pl = h.getProfitLoss(), width = (Math.abs(pl) / maxAbs) * 50;
    const flash = h.lastMove > 0 ? "flash-up" : h.lastMove < 0 ? "flash-down" : "";
    const fill = pl >= 0 ? `class="fill g" style="left:50%;width:${width}%"` : `class="fill l" style="left:${50 - width}%;width:${width}%"`;
    return `<tr>
      <td class="rank">${i + 1}</td>
      <td><span class="sym">${esc(h.symbol)}</span><span class="co">${esc(h.name)}</span></td>
      <td class="r">${h.qty}</td>
      <td class="r">${inr(h.buyPrice)}</td>
      <td class="r price ${flash}">${inr(h.currentPrice)}</td>
      <td>${spark(h)}</td>
      <td class="r">${inr(h.getMarketValue())}</td>
      <td><div class="pl"><span class="pl-num ${cls(pl)}">${signed(pl)}<small>${pct(h.getReturnPct())}</small></span>
        <span class="track"><span ${fill}></span></span></div></td>
      <td><button class="x" data-remove="${esc(h.symbol)}" aria-label="Remove ${esc(h.symbol)}">×</button></td>
    </tr>`;
  }).join("");

  const t = portfolio.totals();
  $("sValue").textContent = inr(t.value);
  $("sInvested").textContent = inr(t.invested);
  $("sPnl").textContent = signed(t.pnl);
  $("sPnl").className = cls(t.pnl);
  $("sPnlPct").textContent = portfolio.holdings.length ? pct(t.pct) : "";
  $("sPnlPct").className = cls(t.pnl);

  const byPnl = portfolio.sorted(Comparators.pnlDesc);
  const best = byPnl[0], worst = byPnl[byPnl.length - 1];
  const setExtreme = (a, b, h) => {
    $(a).textContent = h ? h.symbol : "–";
    $(b).textContent = h ? signed(h.getProfitLoss()) : "";
    $(b).className = h ? cls(h.getProfitLoss()) : "";
  };
  setExtreme("sBest", "sBestPnl", best);
  setExtreme("sWorst", "sWorstPnl", worst);
}

/* ---------- Live ticks ---------- */
function start() {
  stop();
  timer = setInterval(() => { portfolio.tickAll(); render(); save(); }, +$("speed").value);
  running = true;
  $("toggle").textContent = "Pause";
  $("liveText").textContent = "Live";
  $("liveBadge").classList.remove("paused");
}
function stop() {
  clearInterval(timer);
  running = false;
  $("toggle").textContent = "Resume";
  $("liveText").textContent = "Paused";
  $("liveBadge").classList.add("paused");
}

/* ---------- Events ---------- */
$("toggle").addEventListener("click", () => (running ? stop() : start()));
$("speed").addEventListener("change", () => { if (running) start(); });

document.querySelector(".seg").addEventListener("click", e => {
  const b = e.target.closest("button[data-sort]");
  if (!b) return;
  sortKey = b.dataset.sort;
  document.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b));
  render();
});

$("rows").addEventListener("click", e => {
  const b = e.target.closest("[data-remove]");
  if (!b) return;
  portfolio.remove(b.dataset.remove);
  save(); render();
});

$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, err = $("formError");
  const symbol = f.symbol.value.trim().toUpperCase(), name = f.name.value.trim();
  const qty = parseInt(f.qty.value, 10), buy = parseFloat(f.buy.value);
  const cur = f.cur.value ? parseFloat(f.cur.value) : buy;
  err.textContent = "";
  if (!symbol || !name) return (err.textContent = "Enter both a symbol and a company name.");
  if (!(qty >= 1)) return (err.textContent = "Quantity must be a whole number of 1 or more.");
  if (!(buy > 0) || !(cur > 0)) return (err.textContent = "Prices must be greater than zero.");
  if (portfolio.has(symbol)) return (err.textContent = symbol + " is already in your portfolio. Remove it first to re-add.");
  portfolio.add(new StockHolding(symbol, name, qty, buy, cur));
  f.reset(); save(); render();
});

$("reset").addEventListener("click", () => { loadSample(); save(); render(); });

/* ---------- Boot ---------- */
load();
render();
start();
