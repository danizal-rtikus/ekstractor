import Dexie from 'dexie';

export const db = new Dexie('KtpExtractorDB');

// Define database schema
// Stores data records and image blobs locally
db.version(1).stores({
  ktp_records: '++id, nik, nama, provinsi, kabupaten, status, createdAt, updatedAt'
});

export default db;
