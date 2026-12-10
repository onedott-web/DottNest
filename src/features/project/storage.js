import { migrateProject, serializeProject } from "../contracts.js";

const DB_NAME = "dottnest-db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_AUTOSAVE = "autosave";
const FALLBACK_KEY = "dottnest.project.v1";

function openDb() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB unavailable"));
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_AUTOSAVE)) {
        db.createObjectStore(STORE_AUTOSAVE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAutosave(project) {
  const payload = serializeProject(project);
  try {
    window.localStorage.setItem(FALLBACK_KEY, payload);
  } catch {
    // Ignore localStorage quota if IndexedDB works
  }
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_AUTOSAVE, STORE_PROJECTS], "readwrite");
      tx.objectStore(STORE_AUTOSAVE).put({ id: "latest", project: JSON.parse(payload), updatedAt: project.updatedAt });
      tx.objectStore(STORE_PROJECTS).put({
        id: project.id,
        name: project.name,
        updatedAt: project.updatedAt,
        partCount: project.parts.length,
        project: JSON.parse(payload),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback already written to localStorage
  }
}

export async function loadLatestProject() {
  try {
    const db = await openDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AUTOSAVE, "readonly");
      const req = tx.objectStore(STORE_AUTOSAVE).get("latest");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record?.project) return migrateProject(record.project);
  } catch {
    // Fall through to localStorage
  }
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (raw) return migrateProject(JSON.parse(raw));
  } catch {
    // Ignore
  }
  return null;
}

export async function listRecentProjects() {
  try {
    const db = await openDb();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  } catch {
    return [];
  }
}

export async function deleteSavedProject(id) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
