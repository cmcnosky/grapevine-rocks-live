(() => {
  "use strict";

  const VERSION = 1;
  const PREFIX = "grl-owner-draft-v1";
  const MAX_RECORD_LENGTH = 4_500_000;
  const branchPattern = /^[a-zA-Z0-9_-]{24,96}$/;

  function failure(code, message, current = null) {
    return { ok: false, error: { code, message }, current };
  }

  function storageFailure(error) {
    const full =
      error?.name === "QuotaExceededError" ||
      error?.name === "NS_ERROR_DOM_QUOTA_REACHED";
    return failure(
      full ? "storage-full" : "storage-unavailable",
      full
        ? "Browser storage is full. Keep the editor open while account sync retries."
        : "This browser could not keep a recovery copy. Keep the editor open while account sync retries.",
    );
  }

  function normalizeAccount(value) {
    const account = String(value || "")
      .trim()
      .toLocaleLowerCase();
    return account && account.length <= 128 ? account : "";
  }

  function prefixFor(account) {
    return PREFIX + ":" + encodeURIComponent(account) + ":";
  }

  function keyFor(account, branchId, generation) {
    return (
      prefixFor(account) + branchId + ":" + String(generation).padStart(10, "0")
    );
  }

  function randomId() {
    if (typeof crypto.randomUUID === "function")
      return crypto.randomUUID().replaceAll("-", "");
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    return [...bytes]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
  }

  function hasCredential(value, seen = new Set()) {
    if (!value || typeof value !== "object") return false;
    if (seen.has(value)) return true;
    seen.add(value);
    for (const [key, child] of Object.entries(value)) {
      if (/^(?:password|token|authorization|accesskey|secret)$/i.test(key))
        return true;
      if (hasCredential(child, seen)) return true;
    }
    seen.delete(value);
    return false;
  }

  function safePayload(value) {
    if (
      !value ||
      typeof value !== "object" ||
      !value.catalog ||
      typeof value.catalog !== "object" ||
      hasCredential(value)
    )
      return failure(
        "invalid-payload",
        "The recovery copy must contain a catalog and no login credentials.",
      );
    try {
      return {
        ok: true,
        payload: JSON.parse(
          JSON.stringify({
            catalog: value.catalog,
            clear: value.clear === true,
            unknownVersion: value.unknownVersion === true,
          }),
        ),
      };
    } catch (_error) {
      return failure(
        "invalid-payload",
        "The recovery copy could not be saved.",
      );
    }
  }

  function validRecord(value, account = "") {
    return Boolean(
      value &&
      value.version === VERSION &&
      normalizeAccount(value.account) === value.account &&
      (!account || value.account === account) &&
      branchPattern.test(String(value.branchId || "")) &&
      Number.isSafeInteger(value.generation) &&
      value.generation > 0 &&
      Number.isSafeInteger(value.baseRevision) &&
      value.baseRevision >= 0 &&
      Number.isSafeInteger(value.syncVersion) &&
      value.syncVersion >= 0 &&
      typeof value.updatedAt === "string" &&
      value.payload?.catalog &&
      typeof value.payload.catalog === "object" &&
      typeof value.payload.clear === "boolean" &&
      typeof value.payload.unknownVersion === "boolean" &&
      !hasCredential(value.payload),
    );
  }

  function branchEntries(account, branchId = "") {
    const prefix = prefixFor(account);
    const entries = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const suffix = key.slice(prefix.length);
      const separator = suffix.lastIndexOf(":");
      const keyBranch = suffix.slice(0, separator);
      const generation = Number(suffix.slice(separator + 1));
      if (
        separator < 1 ||
        !branchPattern.test(keyBranch) ||
        !Number.isSafeInteger(generation) ||
        generation < 1 ||
        (branchId && keyBranch !== branchId)
      )
        continue;
      let record = null;
      try {
        const parsed = JSON.parse(localStorage.getItem(key));
        if (
          validRecord(parsed, account) &&
          parsed.branchId === keyBranch &&
          parsed.generation === generation
        )
          record = parsed;
      } catch (_error) {
        // The key and generation still protect an unreadable newer write.
      }
      entries.push({ key, branchId: keyBranch, generation, record });
    }
    return entries;
  }

  function open({ account: input, baseRevision, syncVersion = 0 } = {}) {
    const account = normalizeAccount(input);
    if (!account) return failure("invalid-account", "The account is invalid.");
    if (!Number.isSafeInteger(baseRevision) || baseRevision < 0)
      return failure("invalid-revision", "The catalog revision is invalid.");
    if (!Number.isSafeInteger(syncVersion) || syncVersion < 0)
      return failure("invalid-sync-version", "The draft version is invalid.");
    try {
      let branchId;
      do branchId = randomId();
      while (branchEntries(account, branchId).length);
      return {
        ok: true,
        handle: {
          account,
          branchId,
          generation: 0,
          baseRevision,
          syncVersion,
        },
      };
    } catch (error) {
      return storageFailure(error);
    }
  }

  function save(handle, value, { syncVersion = handle?.syncVersion } = {}) {
    const account = normalizeAccount(handle?.account);
    const payload = safePayload(value);
    if (!account || !branchPattern.test(String(handle?.branchId || "")))
      return failure("stale-handle", "Open a new recovery branch.");
    if (!payload.ok) return payload;
    if (!Number.isSafeInteger(syncVersion) || syncVersion < 0)
      return failure("invalid-sync-version", "The draft version is invalid.");
    try {
      const entries = branchEntries(account, handle.branchId);
      const latest = entries.reduce(
        (highest, entry) => Math.max(highest, entry.generation),
        0,
      );
      if (latest !== handle.generation)
        return failure(
          "stale-handle",
          "This recovery branch changed. A separate copy was kept.",
          entries.find((entry) => entry.generation === latest)?.record || null,
        );
      const record = {
        version: VERSION,
        account,
        branchId: handle.branchId,
        generation: latest + 1,
        baseRevision: handle.baseRevision,
        syncVersion,
        updatedAt: new Date().toISOString(),
        payload: payload.payload,
      };
      const serialized = JSON.stringify(record);
      if (serialized.length > MAX_RECORD_LENGTH)
        return failure("draft-too-large", "The recovery copy is too large.");
      const key = keyFor(account, record.branchId, record.generation);
      if (localStorage.getItem(key) !== null)
        return failure(
          "stale-handle",
          "A separate copy already uses this generation.",
        );
      localStorage.setItem(key, serialized);
      if (localStorage.getItem(key) !== serialized)
        return failure(
          "storage-unavailable",
          "The recovery copy was not retained.",
        );
      return {
        ok: true,
        handle: { ...handle, generation: record.generation, syncVersion },
        record,
      };
    } catch (error) {
      return storageFailure(error);
    }
  }

  function list(input) {
    const account = normalizeAccount(input);
    if (!account) return failure("invalid-account", "The account is invalid.");
    try {
      const latest = new Map();
      let invalid = 0;
      for (const entry of branchEntries(account)) {
        if (!entry.record) {
          invalid += 1;
          continue;
        }
        const current = latest.get(entry.branchId);
        if (!current || entry.generation > current.generation)
          latest.set(entry.branchId, entry.record);
      }
      const records = [...latest.values()].sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) ||
          right.generation - left.generation,
      );
      return { ok: true, records, invalid };
    } catch (error) {
      return storageFailure(error);
    }
  }

  function removeObserved(value) {
    const account = normalizeAccount(value?.account);
    if (
      !account ||
      !branchPattern.test(String(value?.branchId || "")) ||
      !Number.isSafeInteger(value?.generation) ||
      value.generation < 1
    )
      return failure("stale-handle", "The recovery reference is invalid.");
    try {
      const entries = branchEntries(account, value.branchId);
      const latest = entries.reduce(
        (highest, entry) => Math.max(highest, entry.generation),
        0,
      );
      if (latest > value.generation)
        return failure(
          "draft-conflict",
          "A newer recovery copy was kept.",
          entries.find((entry) => entry.generation === latest)?.record || null,
        );
      for (const entry of entries) localStorage.removeItem(entry.key);
      return { ok: true, removed: entries.length > 0 };
    } catch (error) {
      return storageFailure(error);
    }
  }

  function remove(handle) {
    return removeObserved(handle);
  }

  function removeSaved(record) {
    return removeObserved(record);
  }

  window.GRLDraftStore = Object.freeze({
    open,
    save,
    list,
    remove,
    removeSaved,
  });
})();
