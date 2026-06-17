-- Migration number: 0002 	 2026-05-17T14:16:24.272Z
CREATE TABLE users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NULL DEFAULT 'Anonimo',
  token TEXT NOT NULL UNIQUE,
  creation_date TIMESTAMP NOT NULL DEFAULT (datetime('now')),
  delete_date TIMESTAMP NULL
);

CREATE TABLE headquarters(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL
);

CREATE TABLE schedule(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hq_id INTEGER NOT NULL,
  cycle INTEGER NOT NULL DEFAULT (CAST(strftime('%Y', 'now') AS INTEGER)),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('grado', 'actividad', 'campaña')),
  FOREIGN KEY (hq_id) REFERENCES headquarters(id)
);

CREATE TABLE notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_schedule INTEGER NOT NULL,
  title TEXT NOT NULL,
  autor TEXT NOT NULL,
  body TEXT NOT NULL,
  attachments TEXT NULL,
  creation_date TIMESTAMP NOT NULL DEFAULT (datetime('now')),
  expiration_time TIMESTAMP NOT NULL,
  FOREIGN KEY (id_schedule) REFERENCES schedule(id)
);

CREATE TABLE users_schedule(
  id_user INTEGER NOT NULL,
  id_schedule INTEGER NOT NULL,
  join_date TIMESTAMP NOT NULL DEFAULT (datetime('now')),
  leave_date TIMESTAMP NULL,
  FOREIGN KEY (id_user) REFERENCES users(id),
  FOREIGN KEY (id_schedule) REFERENCES schedule(id),
  PRIMARY KEY (id_user, id_schedule)
);

CREATE TABLE tokens_schedule(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_schedule INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  creation_date TIMESTAMP NOT NULL DEFAULT (datetime('now')),
  expiration_time TIMESTAMP NOT NULL,
  joins INTEGER NOT NULL DEFAULT 0 CHECK(joins>=0),
  FOREIGN KEY (id_schedule) REFERENCES schedule(id)
);
