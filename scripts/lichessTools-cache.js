(() => {
  class Cache {
    constructor(lichessTools) {
      this.lichessTools = lichessTools;
    }

      _lock = '__lock cache keys__';
      _keySuffix = 1;
      _sessionTag;
      _sessionStale = 24 * 60 * 60 * 1000;
      _dbLoaded;
      _dbStore;
      _saveInterval;

      init() {
        const lt = this.lichessTools;
        this._cache = new Map();
        this._semaphore = new LiChessTools.APISemaphore(lt);
        this.loadDb();
      }

      // One IndexedDB record per cache key, so writing a value is a single put: the cache is
      // never re-serialized as one blob and never zipped.
      storeName(persist) {
        return 'LichessTools/Cache-' + persist;
      }

      dbKey(persist, key) {
        return this.storeName(persist) + '/' + encodeURIComponent(String(key));
      }

      getDbStore() {
        const lt = this.lichessTools;
        if (!this._dbStore && lt.storage.supportsDb) this._dbStore = lt.storage.getStore({ db: true });
        return this._dbStore;
      }

      // sessionStorage is per tab, so a tag read from it names the browsing session the session
      // cache belongs to; a record tagged by another tab stays usable until it is reclaimed.
      readSessionTag() {
        const lt = this.lichessTools;
        const tagKey = 'LichessTools.SessionTag';
        const existing = lt.global.sessionStorage?.getItem(tagKey);
        if (existing) return existing;
        const tag = 'tag-' + lt.global.Date.now().toString(36) + '-' + lt.global.Math.random().toString(36).slice(2);
        lt.global.sessionStorage?.setItem(tagKey, tag);
        return tag;
      }

      async loadDb() {
        if (this._dbLoaded) return;
        this._dbLoaded = true;
        const store = this.getDbStore();
        if (!store) return;
        this._sessionTag = this.readSessionTag();
        await Promise.all(['session','local'].map((persist) => this.loadPersist(store, persist)));
        this.migrateBlob(store);
      }

      async loadPersist(store, persist) {
        const lt = this.lichessTools;
        let records;
        try {
          records = await store.getAllItems(this.storeName(persist));
        } catch (e) {
          lt.global.console.debug('cache load failed for ' + persist, e);
          return;
        }
        const stale = [];
        records.forEach((record) => {
          if (!record?.key) return;
          if (this.isForeignSessionStale(record)) {
            stale.push(this.dbKey(persist, record.key));
            return;
          }
          if (record.expiry && record.expiry < Date.now()) {
            stale.push(this.dbKey(persist, record.key));
            return;
          }
          this._cache.set(record.key, record);
        });
        stale.forEach((key) => store.removeItem(key).catch((e) => lt.global.console.debug('cache stale drop failed', e)));
      }

      // IndexedDB is per-origin, so a session record may belong to another tab. Those records stay
      // usable; they are reclaimed only once they have gone a whole day without being rewritten.
      isForeignSessionStale(record) {
        if (record.persist != 'session' || record.tag == this._sessionTag) return false;
        const written = record.written ?? record.expiry;
        return written + this._sessionStale <= Date.now();
      }

      // Entries that still live in the old one-blob-per-persist form move to IndexedDB once, then
      // the blob keys are dropped so the reload does not read both.
      async migrateBlob(store) {
        const lt = this.lichessTools;
        await Promise.all([true, false].map(async (session) => {
          const entries = lt.storage.get('LichessTools.GeneralCache', { session });
          if (!entries?.length) return;
          const persist = session ? 'session' : 'local';
          const records = [];
          entries.forEach((entry) => {
            if (!entry?.[1]?.key) return;
            if (entry[1].expiry && entry[1].expiry < Date.now()) return;
            const record = { ...entry[1], persist, tag: this._sessionTag, written: Date.now() };
            this._cache.set(record.key, record);
            records.push([this.dbKey(persist, record.key), record]);
          });
          try {
            await store.setItems(records);
          } catch (e) {
            lt.global.console.debug('cache migration failed for ' + persist, e);
          }
          lt.storage.set('LichessTools.GeneralCache', undefined, { session });
        }));
      }

      writeRecord(record) {
        const lt = this.lichessTools;
        const store = this.getDbStore();
        if (!store) return;
        const persist = record.persist == 'session' ? 'session' : 'local';
        const key = this.dbKey(persist, record.key);
        try {
          store.setItem(key, record).catch((e) => lt.global.console.debug('cache write failed: ' + record.key, e));
        } catch (e) {
          lt.global.console.debug('cache write failed: ' + record.key, e);
        }
      }

      // Expired records are dropped through the expiry index instead of by rewriting the cache.
      sweepDb() {
        const lt = this.lichessTools;
        const store = this.getDbStore();
        if (!store) return;
        ['local','session'].forEach((persist) => {
          try {
            store.removeAllBy(this.dbKey(persist,'expiry-sweep'),'expiry','upperBound',Date.now())
              .catch((e) => lt.global.console.debug('cache sweep failed for ' + persist, e));
          } catch (e) {
            lt.global.console.debug('cache sweep failed for ' + persist, e);
          }
        });
      }

      save() {
        const lt = this.lichessTools;
        if (!this._saveInterval) {
          this._saveInterval = lt.global.setInterval(()=>{
            lt.global.clearInterval(this._saveInterval);
            this._saveInterval = undefined;
            this.sweepDb();
          },10000);
        }
      }

      getCached(key) {
        const lt = this.lichessTools;
        if (!this._cache) {
          this.init();
        }
        if (this.isLocked(key)) lt.global.console.debug('trying to get '+key+' when locked');
        const cached = this._cache.get(key);
        if (cached) {
          cached.isExpired = cached.expiry < Date.now();
        }
        return cached;
      }

      setCached(key, value, options) {
        if (!this._cache) {
          this.init();
        }
        const cached = {
          key: key,
          value: value,
          expiry: Date.now() + options.interval,
          persist: options.persist,
          written: Date.now(),
          tag: this._sessionTag
        };
        this._cache.set(key, cached);
        this.writeRecord(cached);
        this.save();
      }

      lock(key) {
        if (!this._cache) {
          this.init();
        }
        this._cache.set(key+this._lock,true);
      }

      isLocked(key) {
        return !!this._cache?.get(key+this._lock);
      }

      release(key) {
        this._cache?.delete(key+this._lock);
      }

      waitRelease(key, resolution = 50) {
        const lt = this.lichessTools;
        return new Promise(resolve=>{
          if (this.isLocked(key)) {
            const interval = lt.global.setInterval(()=>{
              if (!this.isLocked(key)) {
                lt.global.clearInterval(interval);
                resolve();
              }
            },resolution);
          } else {
            resolve();
          }
        });
      }

      generateKey(funcName, args, options = {}) {
        let key = options.keyFunction
          ? options.keyFunction(obj, funcName, args)
          : (options.keyPrefix||'') + funcName + JSON.stringify(args);
        if (this._keySuffix) key+='_'+this._keySuffix;
        return key;
      }

      memoizeAsyncFunction(obj, funcName, options) {
        if (!options) throw new Error('No options provided to memoizeAsyncFunction');
        const cache = this;
        const lt = cache.lichessTools;
        const $ = lt.$;

        const original = obj[funcName];
        if (!original) throw new Error('Could not find function '+funcName);
        obj[funcName] = async function (...args) {
          const funcKey = 'sema_'+ (options.keyPrefix||'') + funcName;
          const key = cache.generateKey(funcName, args, options);
          await cache.waitRelease(key);
          const cached = cache.getCached(key);
          if (cached?.value !== undefined && !cached.isExpired) {
            if (options.sliding) {
              cache.setCached(key, cached.value, options);
            }
            return cached.value;
          }
          let apiElem = $('body > .lichessTools-api');
          if (!apiElem.length) {
            apiElem = $('<div class="lichessTools-api">').appendTo('body');
          }
          lt.requestAF(()=>apiElem.toggleClassSafe('lichessTools-apiLoading',true), 'lichessTools-cache');
          try {
            cache.lock(key);
            const immediateResult = options.minTime
              ? cache._semaphore.execute(()=>original.apply(obj, args),funcKey,options.minTime)
              : original.apply(obj, args);
            if (!options.knownSyncFunction) {
              if (!immediateResult?.then) throw new Error('Memoize only works on async functions or known sync functions!');
            }
            const result = await immediateResult;
            if (!options.resultFilter || options.resultFilter(result)) {
              cache.setCached(key, result, options);
            }
            return result;
          } finally {
            cache.release(key);
            lt.requestAF(()=>apiElem.toggleClassSafe('lichessTools-apiLoading',false), 'lichessTools-cache');
          }
        };
        obj[funcName].__originalFunction = original;
      }

      // Synchronous memoize: a pure in-memory cache keyed by a key function (no persistence/expiry).
      static memoize(fn, options = {}) {
        const cache = new LiChessTools.MaxSizedMap(options.size || 10000);
        const keyFn = options.key || ((...args) => JSON.stringify(args));
        return (...args) => {
          const key = keyFn(...args);
          if (cache.has(key)) return cache.get(key);
          const result = fn(...args);
          cache.set(key, result);
          return result;
        };
      }

  }

  LiChessTools.Cache = Cache;
})();