import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import type { Profiles } from "../application/profiles.ts";
export function sqlite(db: DatabaseSync): Profiles {
  db.exec(`CREATE TABLE IF NOT EXISTS profiles(
 id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,session TEXT UNIQUE,expiry INTEGER,
 photo BLOB,mime TEXT,revision TEXT DEFAULT '')`);
  const login =
    db.prepare(`INSERT INTO profiles(id,email,name,session,expiry) VALUES(?,?,?,?,?)
 ON CONFLICT(id) DO UPDATE SET
 name=CASE WHEN profiles.name='' THEN excluded.name ELSE profiles.name END,
 session=excluded.session,expiry=excluded.expiry WHERE profiles.email=excluded.email
 ON CONFLICT(email) DO NOTHING`);
  return {
    login({ id, email, name }, hash, expiry) {
      return login.run(id, email, name, hash, expiry).changes === 1;
    },
    owner(hash, now) {
      return db
        .prepare("SELECT id FROM profiles WHERE session=? AND expiry>?")
        .get(hash, now)?.id as string | undefined;
    },
    set(id, picture) {
      const changed = db
        .prepare("UPDATE profiles SET photo=?,mime=?,revision=? WHERE id=?")
        .run(picture?.bytes ?? null, picture?.type ?? null, randomUUID(), id);
      if (!changed.changes) throw Error("Profile unavailable");
    },
    get(id) {
      const row = db
        .prepare("SELECT name,photo,mime,revision FROM profiles WHERE id=?")
        .get(id)!;
      return {
        name: String(row.name),
        revision: String(row.revision),
        picture: row.photo
          ? { bytes: row.photo as Uint8Array, type: String(row.mime) }
          : null,
      };
    },
  };
}
