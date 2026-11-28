import {getMemoryStore} from "./memoryStore.js";
import {embed} from "../llm-utils/embed.js";

/**
 * Memory retriever.
 */
export class MemoryRetriever {
    /**
     * Constructor.
     */
    constructor() {
        this.memoryStore = getMemoryStore();
    }

    /**
     * Retrieves relevant memories.
     * @param {string} query User query.
     * @param {number} topN Max. number of memories to retrieve. Default is 5.
     * @returns {Promise<[]>} Memories.
     */
    async retrieve(query, topN = 5) {
        const queryEmbedding = await embed(query)

        const memories = this.memoryStore.retrieve(queryEmbedding, topN);

        for (const memory of memories) {
            this.memoryStore.markUsed(memory.id);
        }

        return memories;
    }


}