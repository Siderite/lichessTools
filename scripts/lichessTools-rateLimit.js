(() => {
  class RateLimit {
    constructor(lichessTools) {
      this.lichessTools = lichessTools;
    }

    static strategies = {};

    get name() {
      return 'base';
    }

    get hosts() {
      return [];
    }

    get throttleStatuses() {
      return [ 429 ];
    }

    get delay() {
      return 0;
    }

    async wait(url, options) {
      return 0;
    }

    note(url, status, response) {}

    reset() {}

    static hostOf(url) {
      if (!url) return null;
      if (/^(data|blob):/i.test(url)) return '';
      const host = /^[a-z][a-z0-9+.-]*:\/\/(?<host>[^\/?#\s]+)/i.exec(url);
      return host?.groups?.host?.toLowerCase() || null;
    }

    static appliesTo(strategy, host) {
      if (!host) return false;
      return strategy.hosts.some((pattern)=>host === pattern || host.endsWith('.' + pattern));
    }
  }

  class LichessRateLimit extends RateLimit {
    get name() {
      return 'lichess';
    }

    get hosts() {
      return [ 'lichess.org', 'lichess.dev' ];
    }

    slowMode = false;
    slowModeTimeout = null;
    slowModeMs = 60000;
    slowModeDelayMs = 1000;

    get delay() {
      return this.slowMode ? this.slowModeDelayMs : 0;
    }

    async wait(url, options) {
      return this.delay;
    }

    note(url, status, response) {
      const lt = this.lichessTools;
      lt.global.console.debug('429 received!');
      lt.announce(lt.translator.noarg('serverOverload'));
      this.slowMode = true;
      lt.global.clearTimeout(this.slowModeTimeout);
      this.slowModeTimeout = lt.global.setTimeout(()=>this.slowMode = false, this.slowModeMs);
    }

    reset() {
      if (!this.slowMode) return;
      this.slowMode = false;
      this.lichessTools.global.clearTimeout(this.slowModeTimeout);
      this.slowModeTimeout = null;
    }
  }

  class ChessivityRateLimit extends RateLimit {
    get name() {
      return 'chessivity';
    }

    get hosts() {
      return [ 'chessivity.com' ];
    }

    get throttleStatuses() {
      return [ 429, 503 ];
    }

    static retryAfterSeconds = { 429: 60, 503: 5 };
    static maxWaitMs = 5 * 60 * 1000;

    waitUntil = 0;

    get delay() {
      return Math.max(0, this.waitUntil - Date.now());
    }

    async wait(url, options) {
      return this.delay;
    }

    note(url, status, response) {
      const lt = this.lichessTools;
      const seconds = ChessivityRateLimit.retryAfterSeconds?.[status];
      const ms = Math.min(ChessivityRateLimit.maxWaitMs, (ChessivityRateLimit.retryAfter(response) ?? seconds) * 1000);
      this.waitUntil = Date.now() + ms;
      lt.global.console.debug('Chessivity throttled:', status, 'next request waits', ms, 'ms');
    }

    reset() {
      this.waitUntil = 0;
    }

    static retryAfter(response) {
      const value = response?.headers?.get('retry-after');
      if (!value) return null;
      const seconds = +value;
      if (Number.isFinite(seconds)) return Math.max(0, seconds);
      const date = Date.parse(value);
      return Number.isFinite(date) ? Math.max(0, Math.round((date - Date.now()) / 1000)) : null;
    }
  }

  RateLimit.strategies.base = (lt)=>new RateLimit(lt);
  RateLimit.strategies.lichess = (lt)=>new LichessRateLimit(lt);
  RateLimit.strategies.chessivity = (lt)=>new ChessivityRateLimit(lt);

  LiChessTools.RateLimit = RateLimit;
})();
