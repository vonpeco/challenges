type Backup = Record<string, unknown>;

export type WorkspaceCheckpoint = {
  id: number;
  savedAt: string;
  reason: string;
  backup: Backup;
};

const storeName = "checkpoints";
const limit = 5;

function openHistory(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("vonpeco-backup-history",1);
    request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:"id",autoIncrement:true});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error("Cerrá las otras pestañas para inicializar el historial."));
  });
}

export async function readBackupHistory(): Promise<WorkspaceCheckpoint[]> {
  const db=await openHistory();
  try {
    return await new Promise((resolve,reject)=>{
      const request=db.transaction(storeName).objectStore(storeName).getAll();
      request.onsuccess=()=>resolve(request.result.reverse());
      request.onerror=()=>reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveBackupCheckpoint(reason:string,backup:Backup) {
  const db=await openHistory();
  try {
    await new Promise<void>((resolve,reject)=>{
      const transaction=db.transaction(storeName,"readwrite");
      transaction.oncomplete=()=>resolve();
      transaction.onabort=()=>reject(transaction.error??Error("Se interrumpió el respaldo."));
      const store=transaction.objectStore(storeName);
      store.add({reason,backup,savedAt:new Date().toISOString()});
      const keys=store.getAllKeys();
      keys.onsuccess=()=>{
        for(const key of keys.result.slice(0,-limit))store.delete(key);
      };
    });
  } finally { db.close(); }
}
