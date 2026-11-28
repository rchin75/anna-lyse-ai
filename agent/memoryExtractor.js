import {getMemoryStore} from "./memoryStore.js";
import {embed} from "../llm-utils/embed.js";
import { askOLLAMA} from "./../llm-utils/ollama-util.js";
import { parseJSONString } from "./../llm-utils/json-util.js"
import dotenv from "dotenv";

dotenv.config({quiet: true});
const OLLAMA_MODEL = process.env.OLLAMA_MODEL_MEMORY ? process.env.OLLAMA_MODEL_MEMORY : "gemma3:4b";

/**
 * Memory extractor.
 */
export class MemoryExtractor {
    /**
     * Constructor.
     */
    constructor() {
        this.memoryStore = getMemoryStore();
    }

    /**
     * Runs the memory extractor: extracts and stores memories.
     * @param {string} message The user message.
     * @returns {Promise<void>}
     */
    async run(message) {
        if (this._shouldExtractMemory(message)) {
            const extracted = await this.extractFromMessage(message);
            if (extracted.length === 0) return;
            await this.storeMemories(extracted);
        }
    }

    /**
     * Extracts memories from a user message.
     * @param {string} message The user message.
     * @returns {Promise<*|*[]>} Array of memories.
     */
    async extractFromMessage(message) {
        const prompt = this._buildPrompt(message);

        const response = await askOLLAMA(prompt, OLLAMA_MODEL);

        let memories;
        try {
            memories = parseJSONString(response);
        } catch (e) {
            return []; // fail silently
        }

        return this._processMemories(memories);
    }

    /**
     * Stores the provided memories.
     * @param {[]} memories Array of memories.
     * @returns {Promise<void>}
     */
    async storeMemories(memories) {
        const existing = this.memoryStore.getCandidates(1000);

        for (const mem of memories) {
            if (this._isDuplicate(mem, existing)) continue;

            const embedding = await embed(mem.content);

            this.memoryStore.add({
                content: mem.content,
                type: mem.type,
                importance: mem.importance,
                embedding
            });
        }
    }

    /**
     * Determines if memories should be extracted.
     * @param {string} message The user message.
     * @returns {boolean} True if memories should be extracted.
     * @private
     */
    _shouldExtractMemory(message) {
        // Commands should not be memorized.
        if (message.trim().startsWith('/')) {
            return false;
        }

        const triggers = [
            "i like",
            "i prefer",
            "i want",
            "i need",
            "i always",
            "i never",
            "i hate",
            "i don't like",
            "i dislike",
            "my goal is",
            "i really like",
            "i really prefer",
            "i really want",
            "i really need",
            "i really hate",
            "i really don't like",
            "i really dislike",
            "do you also like",
            "do you also prefer",
            "do you also want",
            "do you also prefer",
            "do you also need",
            "do you also hate",
            "do you agree that",
            "do you agree with me that",
            "excites me",
            "turns me on",
            "turns me off",
            "makes me angry",
            "makes me so angry",
            "makes me happy",
            "makes me so happy",
            "makes me sad",
            "makes me so sad",
            "i crave",
            "i really crave",
            "i desire",
            "i really desire",
            "i believe",
            "i really believe",
            "i love",
            "i really love",
            "i am",
            "i'm",
            "i was",
            "i have",
            "i'd",
            "i had",
            "i got",
            "i really am",
            "i wish",
            "i really wish",
            "i hope",
            "i really hope",
            "i feel",
            "i really feel",
            "i trust",
            "i really trust",
            "i find",
            "my name",
            "my surname",
            "my goal",
            "my aim",
            "my target",
            "my focus",
            "my purpose",
            "my ambition",
            "my passion",
            "my favourite",
            "my love",
            "my fear",
            "my hope",
            "my wish",
            "my age",
            "my birthday",
            "my city",
            "my location",
            "my country",
            "my education",
            "my degree",
            "my status",
            "my gender",
            "my country",
            "my friends",
            "my family",
            "my brother",
            "my sister",
            "my nephew",
            "my cousin",
            "my uncle",
            "my aunt",
            "my grand",
            "my father",
            "my mother",
            "my colleague",
            "my manager",
            "my direct report",
            "with me",
            "against me",
            "looking forward",
            "reflecting",
            "i remember",
            "i learned",
            "i studied",
            "i play",
            "i experiment",
            "i try",
            "i tried",
            "i used to",
            "usually i",
            "normally i",
            "i usually",
            "i normally",
            "i used to",
            "i talk",
            "i walk",
            "i drive",
            "i ride",
            "i drove",
            "i swim",
            "i swam",
            "i fly",
            "i flew",
            "i dive",
            "i dove",
            "i crawl",
            "i lay",
            "i laid",
            "i sit",
            "i sat",
            "i read",
            "i watch",
            "i look",
            "i express",
            "i push",
            "i pull",
            "i commit",
            "i understood",
            "i understand",
            "i meant",
            "i mean",
            "i help",
            "i can",
            "i will",
        ];

        const lower = message.toLowerCase();

        return triggers.some(t => lower.includes(t));
    }

    /**
     * Processes the memories by enriching the data.
     * @param {[]} memories An array of memories.
     * @returns {*} Processed memories array.
     * @private
     */
    _processMemories(memories) {
        return memories
            .filter(m => m.confidence >= 0.7)
            .map(m => ({
                content: this._normalize(m.content),
                type: m.type,
                importance: this._getImportance(m.type)
            }));
    }

    /**
     * Normalizes the text.
     * @param {string} text Text
     * @returns {string} Normalized text.
     * @private
     */
    _normalize(text) {
        return text
            .replace(/^User\s*/i, 'User ')
            .trim();
    }

    /**
     * Gets the importance of the memory based on the provided type.
     * @param {string} type Type.
     * @returns {number} Importance 0-1.0.
     * @private
     */
    _getImportance(type) {
        switch (type) {
            case 'preference': return 0.9;
            case 'fact': return 0.8;
            case 'goal': return 0.85;
            default: return 0.5;
        }
    }

    /**
     * Determines if the memory is a duplicate.
     * @param {{}} newMemory New memory.
     * @param {[]} existingMemories All existing memories.
     * @returns {*} True if a duplicate.
     * @private
     */
    _isDuplicate(newMemory, existingMemories) {
        return existingMemories.some(m =>
            m.content.toLowerCase() === newMemory.content.toLowerCase()
        );
    }

    /**
     * Builds the memory extraction prompt.
     * @param {string} message User message.
     * @returns {string} The prompt.
     * @private
     */
    _buildPrompt(message) {
        return `
Extract long-term useful memories from this message.

Only extract:
- Preferences
- Facts about the user
- Goals

Rules:
- One sentence per memory
- Be concise and specific
- Ignore unimportant details
- Return JSON array only
- If there are no meaningful long-term memories, return [].

Message:
"${message}"

Format:
[
  {
    "type": "preference | fact | goal",
    "content": "...",
    "confidence": 0.0-1.0
  }
]
`;
    }


}