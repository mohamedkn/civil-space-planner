const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize tables
db.serialize(() => {
  // Projects Table
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      croquis_image_url TEXT,
      room_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Rooms Table
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      name TEXT NOT NULL,
      length_m REAL NOT NULL,
      width_m REAL NOT NULL,
      height_m REAL NOT NULL,
      raw_photos TEXT, -- JSON array of file paths
      design_requirements TEXT,
      status TEXT DEFAULT 'pending',
      generated_primary_image TEXT,
      generated_north_image TEXT,
      generated_east_image TEXT,
      generated_south_image TEXT,
      generated_west_image TEXT,
      validation_status TEXT DEFAULT 'passed',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  // Room Elements Table
  db.run(`
    CREATE TABLE IF NOT EXISTS room_elements (
      id TEXT PRIMARY KEY,
      room_id TEXT,
      type TEXT NOT NULL,
      width_m REAL NOT NULL,
      depth_m REAL NOT NULL,
      height_m REAL NOT NULL,
      pos_x REAL NOT NULL,
      pos_y REAL NOT NULL,
      pos_wall TEXT NOT NULL,
      material TEXT,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    )
  `);

  // Room Finishes Table
  db.run(`
    CREATE TABLE IF NOT EXISTS room_finishes (
      id TEXT PRIMARY KEY,
      room_id TEXT,
      flooring_material TEXT,
      flooring_area_m2 REAL,
      ceiling_type TEXT,
      ceiling_area_m2 REAL,
      paint_color TEXT,
      paint_area_m2 REAL,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    )
  `);
});

// Helper functions wrap db queries in Promises
const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

module.exports = {
  db,
  query,
  get,
  run
};
