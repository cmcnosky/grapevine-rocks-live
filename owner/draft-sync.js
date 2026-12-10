/* The published catalog and the private working draft have independent revisions. */
(() => {
  "use strict";

  function canonical(value) {
    return JSON.stringify(value, (_, entry) =>
      entry && typeof entry === "object" && !Array.isArray(entry)
        ? Object.fromEntries(
            Object.keys(entry)
              .sort()
              .map((key) => [key, entry[key]]),
          )
        : entry,
    );
  }

  function snapshotKey(draft) {
    return draft ? canonical(draft.catalog) : "";
  }

  function open(account, request, notify, restore) {
    const store = window.GRLDraftStore;
    let version = null,
      expected = null,
      remote = null,
      desired = null;
    let loaded = false,
      dirty = false,
      conflict = false,
      closed = false;
    let handle = null,
      source = null,
      backup = null,
      localSafe = false;
    let running = null,
      retryTimer = 0,
      typingTimer = 0,
      sequence = 0,
      lastError = "";
    let hasRemoteCopy = false;
    let writeAttempt = null;

    function savedCopies() {
      return store.list(account).records || [];
    }

    function status() {
      if (closed) return;
      let message = "";
      if (conflict)
        message =
          "Another session changed the account draft. Choose which copy to keep.";
      else if (dirty && lastError)
        message = localSafe
          ? "Saved on this device. Account sync will retry."
          : "Draft needs saving. Keep the editor open and retry.";
      else if (dirty)
        message = localSafe
          ? "Saved on this device. Syncing…"
          : "Saving draft…";
      else if (hasRemoteCopy) message = "Draft saved to your account.";
      else if (!loaded)
        message = "Account drafts could not load. Reconnecting…";
      notify(
        message,
        conflict,
        Boolean(lastError),
        savedCopies().filter(
          (record) =>
            record.branchId !== handle?.branchId &&
            record.branchId !== source?.branchId,
        ),
      );
    }

    function retire(record) {
      if (record) store.removeSaved(record);
    }

    function remember() {
      if (!backup || closed) return;
      const payload = {
        catalog: backup.catalog,
        clear: !desired,
        unknownVersion: expected === null,
      };
      if (!handle || handle.baseRevision !== backup.revision) handle = null;
      if (!handle)
        handle = store.open({
          account,
          baseRevision: backup.revision,
          syncVersion: expected ?? 0,
        }).handle;
      let result =
        handle && store.save(handle, payload, { syncVersion: expected ?? 0 });
      if (!result?.ok && result?.error?.code === "stale-handle") {
        // A second tab may have recovered and retired the copy we started with.
        const fork = store.open({
          account,
          baseRevision: backup.revision,
          syncVersion: expected ?? 0,
        });
        if (fork.ok)
          result = store.save(fork.handle, payload, {
            syncVersion: expected ?? 0,
          });
      }
      localSafe = Boolean(result?.ok);
      if (localSafe) {
        handle = result.handle;
        retire(source);
        source = null;
      }
    }

    function forgetBackup() {
      if (handle) store.remove(handle);
      retire(source);
      handle = source = backup = null;
      localSafe = false;
    }

    function applyReply(reply) {
      if (
        !Number.isSafeInteger(reply?.version) ||
        reply.version < 0 ||
        (reply.draft !== null &&
          (!Number.isSafeInteger(reply.draft?.revision) ||
            !reply.draft.catalog ||
            !Array.isArray(reply.draft.catalog.venues)))
      )
        throw new Error("Invalid draft response");
      version = reply.version;
      remote = reply.draft;
      hasRemoteCopy = Boolean(remote);
      loaded = true;
      lastError = "";
    }

    async function read() {
      applyReply(await request("/draft", { method: "GET" }));
      // A write can succeed even when its reply never reaches this browser.
      if (
        writeAttempt &&
        version === writeAttempt.version + 1 &&
        snapshotKey(remote) === writeAttempt.key
      )
        expected = version;
      writeAttempt = null;
    }

    function retryLater() {
      clearTimeout(retryTimer);
      if (!closed && !conflict)
        retryTimer = setTimeout(() => {
          void flush();
        }, 12000);
    }

    async function synchronize() {
      try {
        const reconnecting = !loaded;
        if (reconnecting || lastError) await read();
        if (closed) return;
        if (reconnecting && !dirty) {
          desired = remote;
          expected = version;
          restore(remote);
        }
        while (dirty && !closed && !conflict) {
          const sent = sequence;
          const wanted = desired;
          if (snapshotKey(wanted) !== snapshotKey(remote)) {
            if (expected !== null && version !== expected) {
              conflict = true;
              break;
            }
            if (expected === null && remote) {
              conflict = true;
              break;
            }
            writeAttempt = { version, key: snapshotKey(wanted) };
            const reply = await request("/draft", {
              method: wanted ? "PUT" : "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                wanted ? { version, draft: wanted } : { version },
              ),
            });
            if (closed) return;
            applyReply(reply);
            writeAttempt = null;
          }
          expected = version;
          if (sequence === sent) {
            dirty = false;
            forgetBackup();
          } else {
            remember();
          }
        }
      } catch (error) {
        if (closed) return;
        lastError = "retry";
        if (error.status === 409 || error.status === 412) {
          try {
            await read();
            if (closed) return;
            if (snapshotKey(desired) === snapshotKey(remote)) {
              expected = version;
              retryLater();
            } else conflict = true;
          } catch (_) {
            retryLater();
          }
        } else retryLater();
      } finally {
        status();
      }
    }

    function flush() {
      clearTimeout(typingTimer);
      if (closed || conflict) return Promise.resolve();
      if (!running)
        running = synchronize().finally(() => {
          running = null;
        });
      return running;
    }

    function fromLocal(record) {
      return record.payload.clear
        ? null
        : { revision: record.baseRevision, catalog: record.payload.catalog };
    }

    async function start() {
      try {
        await read();
      } catch (_) {
        lastError = "retry";
        retryLater();
      }
      const local = savedCopies().sort(
        (a, b) =>
          b.updatedAt.localeCompare(a.updatedAt) || b.generation - a.generation,
      )[0];
      if (local) {
        source = local;
        desired = fromLocal(local);
        backup = {
          revision: local.baseRevision,
          catalog: local.payload.catalog,
        };
        expected = local.payload.unknownVersion ? null : local.syncVersion;
        localSafe = dirty = true;
        if (loaded) await flush();
      } else {
        desired = remote;
        expected = version;
      }
      status();
      return desired;
    }

    function queue(draft, baseCatalog, defer = false) {
      if (closed) return;
      if (snapshotKey(desired) === snapshotKey(draft)) {
        if (!defer && dirty && !lastError) void flush();
        return;
      }
      desired = draft;
      backup = draft || {
        revision: baseCatalog.revision,
        catalog: baseCatalog,
      };
      dirty = true;
      sequence++;
      remember();
      status();
      clearTimeout(typingTimer);
      if (defer)
        typingTimer = setTimeout(() => {
          void flush();
        }, 400);
      else void flush();
    }

    async function preparePublish() {
      await flush();
      if (conflict || closed) return false;
      try {
        await read();
        if (closed) return false;
        if (
          version !== expected &&
          snapshotKey(remote) !== snapshotKey(desired)
        ) {
          conflict = true;
          dirty = true;
          backup = desired;
          remember();
          status();
          return false;
        }
        expected = version;
      } catch (_) {
        // Publishing has its own revision check. A read failure cannot certify
        // that the account draft is current; retry before releasing this copy.
        lastError = "retry";
        retryLater();
        status();
        return false;
      }
      return true;
    }

    async function choose(useLocal, record) {
      await flush();
      await read();
      if (closed) return;
      if (record) {
        // The current unsynced branch stays recoverable when switching copies.
        handle = null;
        source = record;
        desired = fromLocal(record);
        backup = {
          revision: record.baseRevision,
          catalog: record.payload.catalog,
        };
        localSafe = true;
      }
      expected = version;
      conflict = false;
      if (useLocal) {
        dirty = true;
        sequence++;
        remember();
        await flush();
      } else {
        forgetBackup();
        desired = remote;
        dirty = false;
      }
      status();
      return desired;
    }

    return {
      start,
      queue,
      flush,
      choose,
      preparePublish,
      savedCopies,
      get activeDraft() {
        return desired;
      },
      get protected() {
        return !dirty || localSafe;
      },
      get conflicted() {
        return conflict;
      },
      get pending() {
        return dirty;
      },
      close() {
        closed = true;
        clearTimeout(retryTimer);
        clearTimeout(typingTimer);
      },
    };
  }
  window.GRLDraftSync = Object.freeze({
    open,
    sameCatalog: (a, b) => canonical(a) === canonical(b),
  });
})();
