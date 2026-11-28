import Database from 'better-sqlite3';
import { cosineSimilarity } from "../llm-utils/embed.js";
import crypto from 'crypto';
import dotenv from "dotenv";

dotenv.config({quiet: true});
const MEMORY_DB_PATH = process.env.MEMORY_DB_PATH ? process.env.MEMORY_DB_PATH : "memory.db";


let memoryStore = null;

/**
 * Gets the memory store singleton.
 * @returns {MemoryStore}
 */
export function getMemoryStore() {
    if (!memoryStore) {
        memoryStore = new MemoryStore();
    }
    return memoryStore;
}

/**
 * Memory store.
 */
class MemoryStore {
    /**
     * Constructor.
     */
    constructor() {
        this.db = new Database(MEMORY_DB_PATH);
        this._init();
    }

    /**
     * Initializes the database.
     * @private
     */
    _init() {
        this.db.prepare(`
            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                content TEXT,
                type TEXT,
                importance REAL,
                created_at INTEGER,
                last_used_at INTEGER,
                usage_count INTEGER,
                embedding TEXT
            )
        `).run();
    }

    /**
     * adds a memory.
     * @param {string} content Content.
     * @param {string} type Type.
     * @param {number} importance Importance.
     * @param {{}} embedding Embedding.
     * @returns {*}
     */
    add({ content, type, importance, embedding }) {
        const id = crypto.randomUUID();
        const now = Date.now();
        const embeddingJson = JSON.stringify(embedding);

        this.db.prepare(`
            INSERT INTO memories (id, content, type, importance, created_at, last_used_at, usage_count,embedding)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, content, type, importance, now, now, 0, embeddingJson);

        return id;
    }

    /**
     * Gets memories from the database.
     * @param limit Limit.
     * @returns {*} Memories.
     * @private
     */
    getCandidates(limit = 1000) {
        return this.db.prepare(`
            SELECT * FROM memories
            ORDER BY created_at DESC
            LIMIT ?
        `).all(limit);
    }

    /**
     * Computes the score.
     * @param {{}} memory Memory.
     * @param {number} similarity Similarity score.
     * @returns {number} Score.
     * @private
     */
    _computeScore(memory, similarity) {
        const now = Date.now();
        const hoursSince = (now - memory.created_at) / (1000 * 60 * 60);

        const recency = Math.exp(-hoursSince / 24);
        const usage = Math.log(1 + memory.usage_count);

        return (
            0.5 * similarity +
            0.2 * memory.importance +
            0.2 * recency +
            0.1 * usage
        );
    }

    /**
     * Retrieves memories.
     * @param {{}} queryEmbedding Query embedding.
     * @param {number} topN Mex. number of memories.
     * @returns {*} Memories.
     */
    retrieve(queryEmbedding, topN = 5) {
        const candidates = this.getCandidates();

        const scored = candidates.map(m => {
            const emb = JSON.parse(m.embedding);
            if (!emb) return null;

            const similarity = cosineSimilarity(queryEmbedding, emb);
            const score = this._computeScore(m, similarity);

            return { ...m, similarity, score };
        }).filter(Boolean);

        // Filter only the most relevant memories, which are the ones with a high similarity.
        const threshold = 0.70;
        const relevantMemories = scored.filter(m => m.similarity > threshold);

        // Next sort on the score.
        relevantMemories.sort((a, b) => b.score - a.score);

        return relevantMemories.slice(0, topN);
    }

    /**
     * Mark the memory as used.
     * @param id Memory ID.
     */
    markUsed(id) {
        this.db.prepare(`
            UPDATE memories
            SET usage_count = usage_count + 1,
                last_used_at = ?
            WHERE id = ?
        `).run(Date.now(), id);
    }

}