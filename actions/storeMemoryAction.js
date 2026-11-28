import AbstractAction from "./abstractAction.js";
import Database from 'better-sqlite3';
import {embed} from "../llm-utils/embed.js";
import crypto from 'crypto';
import * as chrono from 'chrono-node';
import dotenv from "dotenv";

dotenv.config({quiet: true});
const MEMORY_DB_PATH = process.env.MEMORY_DB_PATH ? process.env.MEMORY_DB_PATH : "memory.db";

export default class StoreMemoryAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.db = new Database(MEMORY_DB_PATH);
        this._init();
    }

    /**
     * Initializes the database.
     * @private
     */
    _init() {
        this.db.prepare(`
            CREATE TABLE IF NOT EXISTS memory_items (
                id TEXT PRIMARY KEY,
                title TEXT,
                content TEXT,
                type TEXT,
                due_date TIMESTAMP,
                start_date TIMESTAMP,
                end_date TIMESTAMP,
                created_at INTEGER,
                embedding TEXT
            )
        `).run();
    }

    /**
     * Stores a memory.
     * @param {{}} args {memory_type, title, content, due_date_raw, start_date_raw, end_date_raw}
     * @returns {Promise<?>} Result.
     */
    async handler(args){
        const {memory_type, title, content, due_date_raw, start_date_raw, end_date_raw} = args;

        if (!content) {
            return "No content provided";
        }

        const embedding = await embed(content);

        const id = crypto.randomUUID();
        const now = Date.now();
        const embeddingJson = JSON.stringify(embedding);

        const due_date = this._parseDate(due_date_raw);
        const start_date = this._parseDate(start_date_raw);
        const end_date = this._parseDate(end_date_raw);

        this.db.prepare(`
            INSERT INTO memory_items (id, title, content, type, due_date, start_date, end_date, created_at ,embedding)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, title ? title : content, content, memory_type ? memory_type : "note", due_date, start_date, end_date, now, embeddingJson);

        return "Stored " + memory_type + ": " + title;
    }

    /**
     * Parses a raw date.
     * @param {string} text A raw date such as "tomorrow", "next week Friday", etc.
     * @param {Date} referenceDate Reference date. Now by default.
     * @returns {string|null}
     * @private
     */
    _parseDate(text, referenceDate = new Date()) {
        if (!text || text.length < 1) {
            return null;
        }

        const results = chrono.parse(text, referenceDate);

        if (results.length === 0) return null;

        const date = results[0].start.date();

        return date.toISOString();
    }
}