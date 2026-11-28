import AbstractAction from "./abstractAction.js";
import Database from 'better-sqlite3';
import {embed, cosineSimilarity} from "../llm-utils/embed.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});
const MEMORY_DB_PATH = process.env.MEMORY_DB_PATH ? process.env.MEMORY_DB_PATH : "memory.db";

/**
 * Retrieves memories.
 */
export default class RetrieveMemoryAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super();
        this.db = new Database(MEMORY_DB_PATH);
    }

    /**
     * Retrieves memories.
     * @param {{}} args {memory_type, query}
     * @returns {Promise<?>} Result.
     */
    async handler(args){
        try {
            const {memory_type, query} = args;

            let result = "";
            if (!memory_type) {
                return "No memory type provided";
            }

            const limit = 1000;

            const sql = `
                SELECT * FROM memory_items WHERE [type]='${memory_type}' 
                ORDER BY created_at DESC
                LIMIT ?
            `

            let resultingRecords = [];
            const records =  this.db.prepare(sql).all(limit);

            if (query && query.length > 0) {
                const queryEmbedding = await embed(query);
                const COSINE_WEIGHT = 0.6;
                const KEYWORD_WEIGHT = 0.4;

                const scored = records.map(m => {
                    const emb = JSON.parse(m.embedding);
                    if (!emb) return null;

                    const similarity = cosineSimilarity(queryEmbedding, emb);
                    const titleScore = this._keywordScore(query, m.title);
                    const contentScore = this._keywordScore(query, m.content);
                    const keywordScore = titleScore * 1.5 + contentScore;
                    const score = similarity * COSINE_WEIGHT + keywordScore * KEYWORD_WEIGHT;

                    return { ...m, similarity, keywordScore, score };
                }).filter(Boolean);

                // Filter only the most relevant memories, which are the ones with a high similarity.
                const threshold = 0.65;
                const relevantMemories = scored.filter(m => {
                    if (this._tokenize(query).length < 3) {
                        return m.keywordScore > 0;
                    }
                    return m.similarity > threshold || m.keywordScore > 0;
                });

                // Next sort on the score.
                relevantMemories.sort((a, b) => b.score - a.score);

                resultingRecords = relevantMemories.slice(0, 5);
            } else {
                resultingRecords = records;
            }

            for (const record of resultingRecords) {
                result += "title: " + record.title + "\n";
                result += "contents: " + record.content + "\n";
                if (record.due_date) {
                    result += "due date: " + record.due_date + "\n";
                } else if (record.start_date) {
                    result += "start date: " + record.start_date + "\n";
                    result += "end date: " + record.end_date + "\n";
                }
                result += "\n";
            }

            if (result.trim().length === 0) {
                result = "No results found.";
            }

            return result;
        } catch (error) {
            return ("Error: " + error.message);
        }
    }

    /**
     * Normalizes text.
     * @param {string} text Text.
     * @returns {string} Normalized text.
     * @private
     */
    _normalize(text) {
        return text.toLowerCase().trim();
    }

    /**
     * Tokenizes text.
     * @param {string} text Text.
     * @returns {unknown[]} Tokenized text array.
     * @private
     */
    _tokenize(text) {
        return this._normalize(text)
            .split(/\s+/)
            .filter(w => w.length > 2); // ignore tiny words like "a", "to"
    }

    /**
     * Score based on keywords.
     * @param {string} text Input text.
     * @param {string} query The query.
     * @returns {number} Score.
     * @private
     */
    _keywordScore(text, query) {
        const normText = this._normalize(text);
        const normQuery = this._normalize(query);

        let score = 0;

        // 1. Exact phrase match (strong boost)
        if (normText.includes(normQuery)) {
            score += 1.0;
        }

        // 2. Word overlap
        const words = this._tokenize(normQuery);
        let matches = 0;

        for (const word of words) {
            if (normText.includes(word)) {
                matches++;
            }
        }

        if (words.length > 0) {
            score += matches / words.length; // normalized 0–1
        }

        return score; // typically 0–2
    }
}