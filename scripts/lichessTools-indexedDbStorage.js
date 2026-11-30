(() => {
  const dbQueues = new Map();
  class IndexedDbStorage {
    async getItem(key) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readonly').objectStore(dbInfo.storeName);
        return this.actionPromise(store.get(dbInfo.itemName),true);
      });
    }

    async setItem(key, value) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
        return this.actionPromise(store.put(value, dbInfo.itemName),true);
      });
    }

    async removeItem(key) {
      const dbInfo = this.getDbInfo(key);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
        return this.actionPromise(store.delete(dbInfo.itemName),true);
      });
    }

    async clearStore(key) {
      const dbInfo = this.getDbInfo(key, true);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
        return this.actionPromise(store.clear(),true);
      });
    }

    async getAllItems(key) {
      const dbInfo = this.getDbInfo(key, true);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readonly').objectStore(dbInfo.storeName);
        return this.readCursor(store.openCursor(), db);
      });
    }

    async setItems(entries) {
      if (!entries?.length) return;
      const dbInfo = this.getDbInfo(entries[0][0], true);
      return this.queueDb(dbInfo, (db) => {
        const store = db.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
        return Promise.all(entries.map(([key, value]) => this.actionPromise(store.put(value, this.getDbInfo(key).itemName))))
          .finally(()=>db.close());
      });
    }

    getDbInfo(key, ignoreItem) {
      const match=/^(?<dbName>[^\/]+?)\/(?<storeName>[^\/]+?)(?:\/(?<itemName>[^\/]+))?$/.exec(key);
      if (!match) throw new Error('Invalid db storage key: '+key);
      const { dbName, storeName, itemName } = match.groups;
      if (!ignoreItem && !itemName) throw new Error('Item name cannot be empty');
      return { dbName, storeName, itemName };
    }

    async removeAllBy(key, fieldName, method, threshold) {
      const dbInfo = this.getDbInfo(key);
      if (method !== 'upperBound') {
        throw new Error(`Unsupported method: ${method}. Only 'upperBound' is supported.`);
      }
      return this.queueDb(dbInfo, (db) => this.removeByIndex(db, dbInfo, fieldName, threshold));
    }

    async removeByIndex(db, dbInfo, fieldName, threshold) {
      let store = db.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
      let currentDb = db;
      if (!store.indexNames.contains(fieldName)) {
        currentDb.close();
        currentDb = await this.upgradeDbWithIndex(dbInfo, fieldName);
        store = currentDb.transaction([dbInfo.storeName],'readwrite').objectStore(dbInfo.storeName);
      }
      const range = IDBKeyRange.upperBound(threshold, true);
      const request = store.index(fieldName).openCursor(range);
      const deletions = [];

      return new Promise((resolve, reject) => {
        request.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            deletions.push(this.actionPromise(store.delete(cursor.primaryKey)));
            cursor.continue();
          } else {
            Promise.all(deletions)
              .then(()=>resolve({ length: deletions.length }))
              .catch(reject)
              .finally(()=>{
                currentDb.close();
              });
          }
        };
        request.onerror = (event) => {
          currentDb.close();
          reject(new Error(`Cursor error: ${event.target.error}`));
        };
      });
    }

    async upgradeDbWithIndex(dbInfo, fieldName) {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbInfo.dbName, dbInfo.version + 1);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          const txn = event.target.transaction;
          const store = txn.objectStore(dbInfo.storeName);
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
        request.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            items.push(cursor.result);
            cursor.continue();
          } else {
            db.close();
            resolve(items);
          }
        };
        request.onerror = (event) => {
          db.close();
          reject(event.target.error);
        };
      });
    }

    // Only one connection lifecycle per dbName may be live at a time: concurrent opens on the
    // same database block each other, and an upgrade blocks every other connection. Chaining the
    // per-db tail keeps writes, reads and index upgrades from interleaving into blocked errors.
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
          if (e.target.error.name === "QuotaExceededError") {
            globalThis.console.warn("Storage limit reached!");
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
              globalThis.console.debug("Database is outdated, please reload the page.",ev)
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