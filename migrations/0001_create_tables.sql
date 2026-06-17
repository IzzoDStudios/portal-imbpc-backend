-- Migration number: 0001 	 2026-04-23T20:51:46.179Z
CREATE TABLE users(
  	id INTEGER PRIMARY KEY,
  	token TEXT NOT NULL UNIQUE,
  	creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  	delete_date TIMESTAMP NULL
);

CREATE TABLE classes(
	id INTEGER PRIMARY KEY,
  	name TEXT NOT NULL,
  	token TEXT NOT NULL UNIQUE, 
  	creation_date TIMESTAMP NOT NULL DEFAULT CURRENT_DATE,
  	expiration_date TIMESTAMP NULL
);

CREATE TABLE notices(
	id INTEGER PRIMARY KEY,
  	id_class INTEGER NOT NULL,
  	title TEXT NOT NULL,
  	autor TEXT DEFAULT 'No Identificado',
  	body TEXT NOT NULL,
  	attachments TEXT NULL,
  	creation_date TIMESTAMP NOT NULL DEFAULT CURRENT_DATE,
  	expiration_date TIMESTAMP NOT NULL,
  	FOREIGN KEY(id_class) REFERENCES classes(id)
);

CREATE TABLE tokens_classes(
	id INTEGER PRIMARY KEY,
  	id_class INTEGER NOT NULL,
  	token TEXT UNIQUE NOT NULL,
  	creation_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  	expiration_date TIMESTAMP NOT NULL,
  	joins INTEGER NOT NULL DEFAULT 0,
  
  	FOREIGN KEY (id_class) REFERENCES classes(id)
);

CREATE TABLE user_classes(
  	id_user INTEGER NOT NULL,
	id_class INTEGER NOT NULL,
  	join_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  	leave_date TIMESTAMP NULL,
  
  	PRIMARY KEY (id_user, id_class), 
  	FOREIGN KEY (id_user) REFERENCES users(id),
  	FOREIGN KEY (id_class) REFERENCES classes(id)
);
