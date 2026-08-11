import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { ENV } from '../config/env';
import { NotificationItem } from '@microservices/shared';

export class NotificationLogDB {
  private static instance: NotificationLogDB;
  private db!: sqlite3.Database;

  private constructor() {}

  public static getInstance(): NotificationLogDB {
    if (!NotificationLogDB.instance) {
      NotificationLogDB.instance = new NotificationLogDB();
    }
    return NotificationLogDB.instance;
  }

  public async init(): Promise<void> {
    const dbPath = path.resolve(process.cwd(), ENV.DB_PATH);
    const dbDir = path.dirname(dbPath);

    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('[Notification DB] Failed to open SQLite database:', err);
          return reject(err);
        }

        console.log(`[Notification DB] SQLite audit database connected at ${dbPath}`);
        this.createTables()
          .then(resolve)
          .catch(reject);
      });
    });
  }

  private async createTables(): Promise<void> {
    const query = `
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        email TEXT NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        status TEXT NOT NULL,
        attempts INTEGER NOT NULL,
        timestamp TEXT NOT NULL
      );
    `;
    return new Promise((resolve, reject) => {
      this.db.run(query, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  public async saveNotification(item: NotificationItem): Promise<void> {
    const query = `
      INSERT INTO notifications (id, user_id, email, type, title, body, status, attempts, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    return new Promise((resolve, reject) => {
      this.db.run(
        query,
        [
          item.id,
          item.userId,
          item.email,
          item.type,
          item.title,
          item.body,
          item.status,
          item.attempts,
          item.timestamp,
        ],
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    });
  }

  public async getNotificationsForUser(userId: string): Promise<NotificationItem[]> {
    const query = `SELECT * FROM notifications WHERE user_id = ? ORDER BY timestamp DESC`;
    return new Promise((resolve, reject) => {
      this.db.all(query, [userId], (err, rows: any[]) => {
        if (err) return reject(err);
        const mapped = rows.map((r) => ({
          id: r.id,
          userId: r.user_id,
          email: r.email,
          type: r.type,
          title: r.title,
          body: r.body,
          status: r.status,
          attempts: r.attempts,
          timestamp: r.timestamp,
        }));
        resolve(mapped);
      });
    });
  }

  public close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) return reject(err);
        console.log('[Notification DB] SQLite database closed.');
        resolve();
      });
    });
  }
}

export const notificationDb = NotificationLogDB.getInstance();
