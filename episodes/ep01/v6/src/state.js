/* EP01 巨人住宅 · 规则引擎 V1（纯逻辑，可在 Node 与浏览器同用）
 * 依据：《人间乐园》第一季八个世界游戏规则 V7.4.2 与 01-05、01-12、01-19；
 * 约定：所有方法返回 {ok, reason?}；时间单位秒；不读 DOM / 不依赖 THREE。
 * 规则原文要点：
 *  - 两句短音后读规则；10 秒准备（只能观察/说话/打手势）；最后一秒结束即开主钟；时限 30:00。
 *  - 三枚不同芯片进绿垫接收槽才算齐（同一枚送两遍只算一次）→ 钥匙弹出 → 取钥 → 插钥 → 六人各按本人掌印。
 *  - 判分只查六个有效记录，不要求同时按；插钥匙前按下的不补记，替人按也不算。
 *  - 越棕线 → 暂时出局（可说话，不能操作：不能碰任务物 / 压杆 / 按掌印）；已归垫芯片仍算数。
 *  - 任一在场队友连续压杆 45 秒可救人；松手或换人从头算；主钟不停；仓内不能自救。
 *  - 同一帧既越界又碰目标 → 先判越界；六人全出局 → 立即失败；超时未集齐六掌 → 失败。
 *  - 压哨：30:00 整完成有效，30:01 失败（规则手册「换手晚一秒」判例）。
 * 判分与人物接触分层。first-live.js、third-mechanism.js 及 final-live.js 另管实体互动。
 */
(function (root, factory) {
  const API = factory();
  if (typeof module === 'object' && module.exports) module.exports = API;
  if (root) root.EP01Game = API;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const PLAYERS = [
    { id: 'aye',   name: '阿野' },
    { id: 'zhou',  name: '周之之' },
    { id: 'cheng', name: '程希' },
    { id: 'ji',    name: '纪衡' },
    { id: 'chen',  name: '陈默' },
    { id: 'lin',   name: '林序' }
  ];
  const IDS = PLAYERS.map(p => p.id);
  // 剧情里的按掌顺序（周、林、程、纪、阿野、陈默）；规则判分不要求这个顺序。
  const DRAMA_PALM_ORDER = ['zhou', 'lin', 'cheng', 'ji', 'aye', 'chen'];
  const DEFAULTS = { prepSeconds: 10, gapSeconds: 0, limitSeconds: 1800, rescueSeconds: 45 };
  const EPS = 1e-9;

  function fmt(t) {
    const s = Math.max(0, Math.floor(t + 1e-6));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function isId(id) { return IDS.includes(id); }

  class EP01Game {
    constructor(options) {
      this.options = Object.assign({}, DEFAULTS, options || {});
      this.reset();
    }
    reset() {
      const o = this.options;
      this.phase = 'idle';            // idle → prep → gap → running → success | failed
      this.prepLeft = o.prepSeconds;
      this.gapLeft = 0;
      this.elapsed = 0;
      this.chips = [false, false, false];
      this.keyReady = false;
      this.keyTakenBy = null;
      this.keyInserted = false;
      this.keyInsertedBy = null;
      this.keyInsertedAt = null;
      this.palms = {}; IDS.forEach(id => { this.palms[id] = null; });
      this.out = {}; IDS.forEach(id => { this.out[id] = false; });
      this.outAt = {}; IDS.forEach(id => { this.outAt[id] = null; });
      this.rescue = { holder: null, progress: 0, active: false, completed: 0, lastCompletedAt:null };
      this.successAt = null;
      this.failReason = null;
      this.events = [];
      this._seq = 0;
      this._log('reset', {});
      return this.getState();
    }
    _log(type, data) {
      const ev = Object.assign({ seq: ++this._seq, t: +this.elapsed.toFixed(4), phase: this.phase, type }, data || {});
      this.events.push(ev);
      if (this.events.length > 400) this.events.shift();
      return ev;
    }

    /* ---------- 时钟 ---------- */
    startPrep() {
      if (this.phase !== 'idle') return { ok: false, reason: 'already-started' };
      this.phase = 'prep';
      this.prepLeft = this.options.prepSeconds;
      this._log('prep', { seconds: this.options.prepSeconds });
      return { ok: true };
    }
    tick(dt) {
      if (!Number.isFinite(dt) || !(dt > 0) || this.phase === 'idle' || this.phase === 'success' || this.phase === 'failed') return;
      let t = dt, guard = 0;
      while (t > 1e-12 && guard++ < 8) {
        if (this.phase === 'prep') {
          const use = Math.min(t, this.prepLeft);
          this.prepLeft -= use; t -= use;
          if (this.prepLeft <= 1e-12) { this.prepLeft = 0; this.gapLeft = this.options.gapSeconds; this.phase = this.gapLeft > 0 ? 'gap' : 'running'; this._log(this.gapLeft > 0 ? 'gap' : 'start', {}); }
        } else if (this.phase === 'gap') {
          const use = Math.min(t, this.gapLeft);
          this.gapLeft -= use; t -= use;
          if (this.gapLeft <= 1e-12) { this.gapLeft = 0; this.phase = 'running'; this.elapsed = 0; this._log('start', {}); }
        } else if (this.phase === 'running') {
          const use=t;t=0;const begin=this.elapsed,end=begin+use;
          // A delayed render frame is not an extra rescue second. Resolve the
          // exact continuous 45s contact instant only before/on the deadline.
          // Main clock still advances; at >30:00 an incomplete game fails.
          if(this.rescue.active&&this.rescue.holder&&!this.out[this.rescue.holder]){
            const need=Math.max(0,this.options.rescueSeconds-this.rescue.progress),
                  allowed=Math.max(0,Math.min(use,this.options.limitSeconds-begin));
            if(need<=allowed+EPS){
              this.elapsed=begin+need;this.rescue.progress=this.options.rescueSeconds;this._completeRescue();
            }else this.rescue.progress+=allowed;
          }
          this.elapsed=end;
          if(this.phase==='running'&&this.elapsed>this.options.limitSeconds+EPS)this._fail('timeout');
        } else break;
      }
    }

    /* ---------- 判定 ---------- */
    _canAct(id) {
      return this.phase === 'running' && isId(id) && !this.out[id];
    }
    _fail(reason) {
      if (this.phase === 'failed' || this.phase === 'success') return;
      this.phase = 'failed';
      this.failReason = reason;
      this._log('failed', { reason });
    }

    /* ---------- 任务物：三枚芯片 → 绿垫接收槽 ---------- */
    deliverChip(i, by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      const idx = Number(i) - 1;
      if (!(Number.isInteger(idx) && idx >= 0 && idx < 3)) return { ok: false, reason: 'bad-chip' };
      if (!this._canAct(by)) return { ok: false, reason: 'not-eligible' };
      if (this.chips[idx]) return { ok: false, reason: 'duplicate' };   // 同一枚送两遍只算一次
      this.chips[idx] = true;
      this._log('chip', { chip: Number(i), count: this.chips.filter(Boolean).length });
      if (this.chips.every(Boolean)) { this.keyReady = true; this._log('keyReady', {}); }
      return { ok: true, chipsIn: this.chips.filter(Boolean).length, keyReady: this.keyReady };
    }

    /* ---------- 钥匙 ---------- */
    takeKey(by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      if (!this.keyReady) return { ok: false, reason: 'no-key' };
      if (this.keyTakenBy) return { ok: false, reason: 'already-taken' };
      if (!this._canAct(by)) return { ok: false, reason: 'not-eligible' };
      this.keyTakenBy = by;
      this._log('keyTaken', { by: by });
      return { ok: true };
    }
    // A physical key is a task object; a carrier who crosses the danger
    // boundary loses it at their last accessible point, not into the pod.
    dropKey(by,voluntary=false) {
      if(!this.keyReady||this.keyInserted||this.keyTakenBy!==by||(!this.out[by]&&!(voluntary&&this._canAct(by))))return {ok:false,reason:'key-not-dropped'};
      this.keyTakenBy=null;this._log('keyDropped',{by});return {ok:true};
    }
    transferKey(from,to) {
      if(this.phase!=='running'||!this._canAct(from)||!this._canAct(to)||this.keyTakenBy!==from||this.keyInserted||from===to)return {ok:false,reason:'invalid-handoff'};
      this.keyTakenBy=to;this._log('keyHandoff',{from,to});return {ok:true};
    }
    insertKey(by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      if (!this.keyReady) return { ok: false, reason: 'no-key' };
      if (!this.keyTakenBy) return { ok: false, reason: 'key-not-taken' };
      if(this.keyTakenBy!==by)return {ok:false,reason:'not-key-holder'};
      if (this.keyInserted) return { ok: false, reason: 'already-inserted' };
      if (!this._canAct(by)) return { ok: false, reason: 'not-eligible' };
      this.keyInserted = true;
      this.keyInsertedBy = by;
      this.keyInsertedAt = this.elapsed;
      this._log('keyInserted', { by: by });
      return { ok: true };
    }

    /* ---------- 掌印：六名本人、插钥之后、每人一次 ---------- */
    pressPalm(by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      if (!this.keyInserted) return { ok: false, reason: 'key-not-inserted' };  // 插钥匙前按下的不补记
      if (!isId(by)) return { ok: false, reason: 'unknown-player' };
      if (this.out[by]) return { ok: false, reason: 'out' };                    // 出局者不能操作
      if (this.palms[by] != null) return { ok: false, reason: 'duplicate' };    // 替人按 / 重复按都不算
      this.palms[by] = this.elapsed;
      this._log('palm', { by: by });
      const count = IDS.filter(id => this.palms[id] != null).length;
      if (count === 6) {
        this.phase = 'success';
        this.successAt = this.elapsed;
        this._log('success', { at: this.successAt });
      }
      return { ok: true, palms: count, success: this.phase === 'success' };
    }

    /* ---------- 棕线：越线出局 ---------- */
    crossLine(by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      if (!isId(by)) return { ok: false, reason: 'unknown-player' };
      if (this.out[by]) return { ok: false, reason: 'already-out' };
      this.out[by] = true;
      this.outAt[by] = this.elapsed;
      this._log('out', { by: by });
      if (this.rescue.active && this.rescue.holder === by) this._resetRescue('holder-out');
      if (IDS.every(id => this.out[id])) this._fail('all-out');                 // 六人全出局 → 立即失败
      return { ok: true, allOut: IDS.every(id => this.out[id]) };
    }

    /* ---------- 救援杆：同一在场队友连续 45 秒 ---------- */
    pressRescue(by) {
      if (this.phase !== 'running') return { ok: false, reason: 'not-running' };
      if (!isId(by)) return { ok: false, reason: 'unknown-player' };
      if (this.out[by]) return { ok: false, reason: 'out-cannot-rescue' };     // 仓里的人不能自救
      if (!IDS.some(id => this.out[id])) return { ok: false, reason: 'nobody-out' };
      if (this.rescue.active && this.rescue.holder === by) return { ok: true, already: true };
      // 新接手（换人）= 从头算
      this.rescue.holder = by;
      this.rescue.active = true;
      this.rescue.progress = 0;
      this._log('rescueDown', { by: by });
      return { ok: true };
    }
    releaseRescue() {
      if (!this.rescue.active) return { ok: false, reason: 'not-pressing' };
      this._resetRescue('released');
      return { ok: true };
    }
    _resetRescue(reason) {
      this.rescue.active = false;
      this.rescue.holder = null;
      this.rescue.progress = 0;
      this.rescue._lastReset = reason;
      this._log('rescueReset', { reason: reason });
    }
    _completeRescue() {
      const freed = IDS.filter(id => this.out[id]);
      freed.forEach(id => { this.out[id] = false; });
      this.rescue.active = false;
      this.rescue.holder = null;
      this.rescue.progress = 0;
      this.rescue.completed += 1;this.rescue.lastCompletedAt=this.elapsed;
      this._log('rescued', { freed: freed });
    }

    // Frame order is explicit: all hazard crossings before ordinary goals.
    applyFrame(actions){
      const ordered=[...actions].sort((a,b)=>(a.op==='crossLine'?0:1)-(b.op==='crossLine'?0:1));
      const allow=new Set(['crossLine','deliverChip','pressRescue','releaseRescue','takeKey','transferKey','insertKey','pressPalm']);
      return ordered.map(a=>({op:a.op,...(allow.has(a.op)?this[a.op](...(a.args||[])):{ok:false,reason:'unknown-action'})}));
    }
    /* ---------- 只读派生量 ---------- */
    get chipsIn() { return this.chips.filter(Boolean).length; }
    get palmCount() { return IDS.filter(id => this.palms[id] != null).length; }
    get outCount() { return IDS.filter(id => this.out[id]).length; }
    get remaining() { return Math.max(0, this.options.limitSeconds - this.elapsed); }

    /* ---------- 状态快照 ---------- */
    getState() {
      const count = IDS.filter(id => this.palms[id] != null).length;
      const chipsIn = this.chips.filter(Boolean).length;
      return {
        phase: this.phase,
        elapsed: this.elapsed,
        remaining: Math.max(0, this.options.limitSeconds - this.elapsed),
        prepLeft: this.prepLeft,
        gapLeft: this.gapLeft,
        clock: fmt(this.elapsed),
        chips: this.chips.slice(),
        chipsIn: chipsIn,
        keyReady: this.keyReady,
        keyTakenBy: this.keyTakenBy,
        keyInserted: this.keyInserted,
        keyInsertedBy: this.keyInsertedBy,
        palms: Object.assign({}, this.palms),
        palmCount: count,
        out: Object.assign({}, this.out),
        outCount: IDS.filter(id => this.out[id]).length,
        rescue: { holder: this.rescue.holder, progress: this.rescue.progress, active: this.rescue.active, completed: this.rescue.completed, lastCompletedAt:this.rescue.lastCompletedAt, required: this.options.rescueSeconds },
        successAt: this.successAt,
        failReason: this.failReason,
        limit: this.options.limitSeconds,
        events: this.events.length
      };
    }
    getSummaryText() {
      const s = this.getState();
      const P = n => (PLAYERS.find(p => p.id === n) || { name: n }).name;
      if (s.phase === 'success') return '挑战成功 · 主钟停在 ' + fmt(s.successAt) + ' · 余 ' + fmt(s.remaining);
      if (s.phase === 'failed') return '挑战失败 · ' + (s.failReason === 'timeout' ? '超时' : s.failReason === 'all-out' ? '全员出局' : s.failReason);
      if (s.phase !== 'running') return s.phase === 'prep' ? '准备 ' + Math.ceil(s.prepLeft) + ' 秒（只能观察/说话/打手势）' : s.phase === 'gap' ? '倒数结束，空一秒…' : '未开始';
      const parts = [];
      parts.push('芯片 ' + s.chipsIn + '/3');
      if (s.keyReady) parts.push(s.keyInserted ? '钥已插' : s.keyTakenBy ? '钥在' + P(s.keyTakenBy) : '钥匙已弹出');
      parts.push('掌印 ' + s.palmCount + '/6');
      if (s.outCount) parts.push('出局 ' + IDS.filter(id => s.out[id]).map(P).join('/'));
      if (s.rescue.active) parts.push('救援 ' + s.rescue.progress.toFixed(1) + '/45s（' + P(s.rescue.holder) + '）');
      return parts.join(' · ');
    }
  }

  EP01Game.PLAYERS = PLAYERS;
  EP01Game.IDS = IDS;
  EP01Game.DRAMA_PALM_ORDER = DRAMA_PALM_ORDER;
  EP01Game.DEFAULTS = DEFAULTS;
  EP01Game.fmt = fmt;
  return EP01Game;
});