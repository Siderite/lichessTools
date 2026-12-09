(() => {
  const dbQueues = new Map();
  class IndexedDbStorage {
    async getItem(key) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readonly');
        return this.actionPromise(store.get(dbInfo.itemName),true);
      });
    }

    async setItem(key, value) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readwrite');
        return this.actionPromise(store.put(value, dbInfo.itemName),true);
      });
    }

    async removeItem(key) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readwrite');
        return this.actionPromise(store.delete(dbInfo.itemName),true);
      });
    }

    async clearStore(key) {
      const dbInfo = this.getDbInfo(key, true);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readwrite');
        return this.actionPromise(store.clear(),true);
      });
    }

    async getAllItems(key) {
      const dbInfo = this.getDbInfo(key, true);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readonly');
        return this.readCursor(store.openCursor(), db);
      });
    }

    async setItems(entries) {
      if (!entries?.length) return;
      const dbInfo = this.getDbInfo(entries[0][0], true);
      const writes = entries.map(([key, value]) => [value, this.getDbInfo(key).itemName]);
      return this.queueDb(dbInfo, (db) => {
        const store = this.openStore(db, dbInfo, 'readwrite');
        return Promise.all(writes.map(([value, itemName]) => this.actionPromise(store.put(value, itemName))))
          .finally(()=>db.close());
      });
    }

    getDbInfo(key, ignoreItem) {
      const match=/^(?<dbName>[^\/]+?)\/(?<storeName>[^\/]+?)(?:\/(?<itemName>[^\/]+))?$/.exec(key);
      if (!match) throw new Error('Invalid db storage key: '+key);
      const { dbName, storeName, itemName } = match.groups;
      if (!ignoreItem && !itemName) throw new Error('Item name cannot be empty');
      return { dbName, storeName, itemName, version: undefined };
    }

    openStore(db, dbInfo, mode) {
      return db.transaction([dbInfo.storeName],mode).objectStore(dbInfo.storeName);
    }

    async removeAllBy(key, fieldName, method, threshold) {
      const dbInfo = this.getDbInfo(key);
      if (method !== 'upperBound') {
        throw new Error(`Unsupported method: ${method}. Only 'upperBound' is supported.`);
      }
      return this.queueDb(dbInfo, (db) => this.removeByIndex(db, dbInfo, fieldName, threshold));
    }

    // probe first: the connection the upgrade drops must own no unfinished transaction
    async removeByIndex(db, dbInfo, fieldName, threshold) {
      let currentDb = db;
      const probe = this.openStore(db, dbInfo, 'readonly');
      if (!probe.indexNames.contains(fieldName)) {
        db.close();
        currentDb = await this.upgradeDbWithIndex(dbInfo, fieldName);
      }
      const store = this.openStore(currentDb, dbInfo, 'readwrite');
      const range = IDBKeyRange.upperBound(threshold, true);
      const request = store.index(fieldName).openCursor(range);
      const deletions = [];
      return new Promise((resolve, reject) => {
        const fail = (event) => {
          currentDb.close();
          reject(new Error(`Cursor error: ${event.target.error}`));
        };
        request.onsuccess = (event) => {
          const cursor = event.target.result;
          if (!cursor) {
            Promise.all(deletions)
              .then(()=>resolve({ length: deletions.length }))
              .catch(reject)
              .finally(()=>{
                currentDb.close();
              });
            return;
          }
          deletions.push(this.actionPromise(store.delete(cursor.primaryKey)));
          const next = cursor.continue();
          if (next) next.onerror = fail;
        };
        request.onerror = fail;
      });
    }

    async upgradeDbWithIndex(dbInfo, fieldName) {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbInfo.dbName, dbInfo.version + 1);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          const txn = event.target.transaction;
          const store = db.objectStoreNames.contains(dbInfo.storeName)
            ? txn.objectStore(dbInfo.storeName)
            : db.createObjectStore(dbInfo.storeName);
          store.createIndex(fieldName, fieldName, { unique: false });
        };
        request.onblocked = () => reject(new Error('Upgrade blocked: another connection holds '+dbInfo.dbName));
        request.onsuccess = (event) => {
          resolve(event.target.result);
        };
        request.onerror = (event) => {
          reject(new Error(`Upgrade error: ${event.target.error}`));
        };
      });
    }

    readCursor(request, db) {
      const items = [];
      return new Promise((resolve, reject) => {
        const fail = (event) => {
          db.close();
          reject(event.target.error);
        };
        request.onsuccess = (event) => {
          const cursor = event.target.result;
          if (!cursor) {
            db.close();
            resolve(items);
            return;
          }
          items.push(cursor.result);
          const next = cursor.continue();
          if (next) next.onerror = fail;
        };
        request.onerror = fail;
      });
    }

    // concurrent opens on one dbName block each other, so per-db work is chained
    queueDb(dbInfo, work) {
      const previous = dbQueues.get(dbInfo.dbName);
      const chain = (previous ?? this.emptyQueue).then(()=>this.dbConnect(dbInfo)).then((db)=>work(db));
      dbQueues.set(dbInfo.dbName, chain.catch(()=>null));
      return chain;
    }

    emptyQueue = Promise.resolve();

    actionPromise(res,closeAtEnd) {
      return new Promise((resolve, reject) => {
        res.onsuccess = (e) => {
          if (closeAtEnd) {
            const db = e.target.transaction?.db;
            db?.close();
          }
          resolve(e.target.result);
        };
        res.onerror = (e) => {
          if (e.target.error.name === 'QuotaExceededError') {
            globalThis.console.warn('Storage limit reached!');
          }
          if (closeAtEnd) {
            const db = e.target.transaction?.db;
            db?.close();
          }
          reject(e.target.error);
        };
      });
    }

    async dbConnect(dbInfo) {
      return new Promise((resolve, reject) => {
        const versionCheckRequest = globalThis.indexedDB.open(dbInfo.dbName);
        versionCheckRequest.onsuccess = (ev) => {
          const db = ev.target.result;
          const currentVersion = db.version;
          const needsUpgrade = !db.objectStoreNames.contains(dbInfo.storeName);
          db.close();
          const finalVersion = needsUpgrade ? currentVersion+1 : currentVersion;
          dbInfo.version = finalVersion;
          const result = globalThis.indexedDB.open(dbInfo.dbName, finalVersion);
          result.onsuccess = (e) => {
            const result = e.target.result;
            result.onversionchange = (ev)=>{
              result.close();
              globalThis.console.debug('Database is outdated, please reload the page.',ev)
            };
            resolve(result);
          };
          result.onerror = (e) => reject(e.target.error ?? 'IndexedDB Unavailable');
          result.onupgradeneeded = (e) => {
            const db = e.target.result;
            const txn = e.target.transaction;
            const store = db.objectStoreNames.contains(dbInfo.storeName)
              ? txn.objectStore(dbInfo.storeName)
              : db.createObjectStore(dbInfo.storeName);
            dbInfo.upgrade?.(e, store);
          };
          result.onblocked = ()=>{
            reject(new Error('Open blocked: another connection holds '+dbInfo.dbName));
          };
        };
        versionCheckRequest.onblocked = () => reject(new Error('Version check blocked for '+dbInfo.dbName));
        versionCheckRequest.onerror = (event) => {
          reject(event.target.error ?? 'IndexedDB version check failed');
        };
      });
    }
  }

  LiChessTools.IndexedDbStorage = IndexedDbStorage;
})();