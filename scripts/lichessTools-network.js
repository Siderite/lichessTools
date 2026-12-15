(() => {
  class Network {
    constructor(lichessTools) {
      this.lichessTools = lichessTools;
      this.rateLimits = {};
    }

    get slowMode() {
      return this.rateLimits?.lichess?.slowMode ?? false;
    }

    getRateLimit(name) {
      if (!name) return null;
      const factory = LiChessTools.RateLimit?.strategies?.[name];
      if (!factory) return null;
      if (!this.rateLimits[name]) this.rateLimits[name] = factory(this.lichessTools);
      return this.rateLimits[name];
    }

    rateLimitFor(url, options) {
      const lt = this.lichessTools;
      const forced = options?.rateLimit;
      if (forced != null) {
        const instance = typeof forced == 'string' ? this.getRateLimit(forced) : forced;
        if (instance) return instance;
        lt.global.console.warn('Unknown rate limit strategy: ' + forced);
      }
      const host = LiChessTools.RateLimit.hostOf(url);
      if (host === null) return this.getRateLimit('lichess');
      if (!host) return this.getRateLimit('base');
      for (const name in LiChessTools.RateLimit?.strategies) {
        const strategy = this.getRateLimit(name);
        if (LiChessTools.RateLimit.appliesTo(strategy, host)) return strategy;
      }
      return this.getRateLimit('base');
    }

      logNetwork(url, size, status, duration) {
        const lt = this.lichessTools;
        const now = Date.now();
        if (!this.networkLog) {
          this.networkLog = lt.jsonParse(_ => lt.global.localStorage.getItem('LiChessTools2.fetch'), { size: 0, count: 0, arr: [], minTime: now });
        }
        this.networkLog.size += size;
        this.networkLog.count++;
        this.networkLog.arr.push({
          time: now,
          url: url,
          size: size,
          status: status,
          duration: duration
        });
        lt.debug > 1 && lt.global.console.debug(url,now,duration);
        if (this.networkLog.arr.length > 20000) {
          const dropped = this.networkLog.arr.splice(0, 2000);
          this.networkLog.size -= dropped.reduce((sum,entry) => sum +(entry.size || 0), 0);
          this.networkLog.count -= dropped.length;
          this.networkLog.minTime = this.networkLog.arr[0].time;
          this.storeLog();
        }
        if (lt.debug) {
          const rate = this.networkLog.size ? Math.round(8 * this.networkLog.size / (now - this.networkLog.minTime)) : 0;
          const avgSize = this.networkLog.size ? Math.round(8 * this.networkLog.size / this.networkLog.count) : 0;
          const logSize = lt.global.JSON.stringify(this.networkLog).length;
          lt.global.console.debug('Fetch log size:', logSize);
          lt.global.console.debug('  ... Bandwith logged:', this.networkLog.size, 'Rate:', rate, 'kbps', 'Avg call size:', avgSize, 'kbps');
        }
      }

      storeLog() {
        const lt = this.lichessTools;
        const text = lt.global.JSON.stringify(this.networkLog);
        lt.global.localStorage.setItem('LiChessTools2.fetch', text);
      }

      async json(url, options) {
        const lt = this.lichessTools;
        if (!options) options = {};
        if (!options.headers) options.headers = {};
        options.headers.Accept ||= (options.ndjson
                            ? 'application/x-ndjson'
                            : 'application/json');
        if (!options?.noRequestedWithHeader) {
          options.headers['x-requested-with'] ||= 'XMLHttpRequest';
        }
        const json = await this.fetch(url, options);
        if (!json) return null;
        if (options.ndjson) {
          return lt.ndjsonParse(json);
        } else {
          return lt.jsonParse(json);
        }
      }

      async postForm(url, data, options) {
        const params = new URLSearchParams();
        if (data) {
          for (const key in data) {
            params.append(key, data[key]);
          }
        }
        return await this.fetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
          ...options
        });
      }

      async fetch(url, options) {
        const lt = this.lichessTools;
        const console = lt.global.console;
        let status = null;
        try {
          let args = null;
          if (url instanceof URL) {
            url = url.href;
          }
          if (typeof url != 'string') {
            args = url.args;
            url = url.url;
          }
          if (!url) throw new Error('URL has to be string or {url, args}');
          if (args) {
            for (const k in args) {
              url = url.replace('{' + k + '}', lt.global.encodeURIComponent(args[k]));
            }
          }
          const rateLimit = this.rateLimitFor(url, options);
          const waitMs = await rateLimit?.wait(url, options);
          if (waitMs > 0) await lt.timeout(waitMs);
          const ltHeader = `LiChessTools/${lt.currentOptions?.version}`;
          if (!options?.noUserAgent) {
            options = {...options,headers: { ...options?.headers,'X-UA': ltHeader } };
          }
          const startTime = performance.now();
          const response = await lt.global.fetch(url, options);
          const endTime = performance.now();
          status = +(response.status);
          if (options?.ignoreStatuses?.includes(status)) {
            this.logNetwork(url, (options?.body?.length || 0), status);
            return null;
          }
          if (!response.ok) {
            console.warn('fetch: ' + url + ': [' + response.type + '] ' + response.status + ' (' + response.statusText + ')');
          }
          if (status >= 400) {
            this.logNetwork(url, (options?.body?.length || 0), status);
            if (rateLimit?.throttleStatuses?.includes(status)) {
              rateLimit.note(url, status, response);
            }
            const err = new Error('Response status: ' + status);
            err.response = response;
            err.url = url;
            err.options = options;
            throw err;
          }
          const text = await response.text();
          this.logNetwork(url, (options?.body?.length || 0) + (text?.length || 0), status, endTime - startTime);
          return text;
        } catch (e) {
          if (e.toString().includes('Failed to fetch')) {
            console.log('Fetch for ' + url + ' failed: ', e, status);
          } else {
            console.warn('Fetch for ' + url + ' failed: ', e, status);
          }
          throw e;
        };
      }

  }

  LiChessTools.Network = Network;
})();