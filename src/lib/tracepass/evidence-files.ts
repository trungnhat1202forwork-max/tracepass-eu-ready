/**
 * Lưu bản PDF/ảnh minh họa ngay trên thiết bị bằng IndexedDB.
 * Không phải Supabase Storage hoặc kho tài liệu dùng chung cho nhiều tài khoản.
 */
const DB_NAME = "tracepass-evidence-local-v1";
const STORE = "files";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Trình duyệt không hỗ trợ IndexedDB."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error ?? new Error("Không mở được kho tệp."));
    request.onsuccess = () => resolve(request.result);
  });
}

export async function saveEvidenceFile(id: string, file: File): Promise<void> {
  if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type))
    throw new Error("Chỉ nhận PDF, PNG hoặc JPG.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Tệp tối đa 15 MB.");
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(file, id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Không lưu được tệp.")); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Lưu tệp bị hủy.")); };
  });
}

export async function getEvidenceFile(id: string): Promise<Blob | null> {
  const db = await openDB();
  return new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(id);
    request.onsuccess = () => { db.close(); resolve((request.result as Blob | undefined) ?? null); };
    request.onerror = () => { db.close(); reject(request.error ?? new Error("Không đọc được tệp.")); };
  });
}
