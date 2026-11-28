import dotenv from "dotenv";
dotenv.config();
const OLLAMA_URL = process.env.OLLAMA_URL ? process.env.OLLAMA_URL : "http://localhost:11434";
const OLLAMA_MODEL_EMBEDDING = process.env.OLLAMA_MODEL_EMBEDDING ? process.env.OLLAMA_MODEL_EMBEDDING : "nomic-embed-text";

/**
 * Creates an embedding vector.
 * @param {string} text A text to use as input.
 * @returns {Promise<*>} The embedding vector.
 */
export async function embed(text) {
    let result = "";
    try {
        const res = await fetch( OLLAMA_URL + "/api/embeddings", {
            method: "POST",
            body: JSON.stringify({
                model: OLLAMA_MODEL_EMBEDDING,
                prompt: text
            })
        });

        const data = await res.json();
        result = data.embedding;
    } catch (error) {
        console.error("Embedding error: ", error);
    }

    return result;
}

/**
 * Cosine similarity function.
 * @param a Embedding A.
 * @param b Embedding B.
 * @returns {number} Similarity score.
 */
export function cosineSimilarity(a, b) {
    let dot = 0, normA = 0, normB = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}