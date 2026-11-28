import { loadSkills } from "./skillRegistry.js";
import { buildPrompt, buildResultPrompt} from "./skillPromptBuilder.js";
import { buildChatPrompt } from "./chatPromptBuilder.js";
import { askOLLAMA} from "./../llm-utils/ollama-util.js";
import { parseJSONString} from "./../llm-utils/json-util.js";
import { retrieveSkills } from "./skillRegistry.js";
import { CommandRunner } from "../runner/commandRunner.js";
import { MemoryExtractor } from "./memoryExtractor.js";
import { MemoryRetriever} from "./memoryRetriever.js";
import { logMessage } from "../index.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});
const OLLAMA_MODEL_FINAL_RESULT = process.env.OLLAMA_MODEL ? process.env.OLLAMA_MODEL : "qwen3:1.7b";
const OLLAMA_MODEL_CHAT = process.env.OLLAMA_MODEL_CHAT ? process.env.OLLAMA_MODEL_CHAT : "gemma3:4b";

/**
 * THe Agent.
 */
export class Agent {
    constructor(name) {
        this.name = name;
        this.conversationMemories = [];
        this.skills = [];
        this.lastResponse = null;
        this.memoryExtractor = new MemoryExtractor();
        this.memoryRetriever = new MemoryRetriever();
    }

    /**
     * Initializes the agent.
     * @returns {Promise<void>}
     */
    async initialize(options = {}) {
        this.skills = await loadSkills();
        let cronJobs = [];
        if (options && options.cronJobs) {
            cronJobs = options.cronJobs;
        }
        this.commandRunner = new CommandRunner(this.skills, cronJobs);
    }

    /**
     * Ask a question to the agent.
     * @param {string} userMessage User message
     * @returns {Promise<any>} JSON result.
     */
    async ask(userMessage) {

        let jsonResult = {};

        try {
            if (userMessage.trim().startsWith('/')) {
                // PROCESS COMMAND
                jsonResult = await this.commandRunner.run(userMessage, this.lastResponse);

                if (userMessage.trim().startsWith('/run')) {
                    const resultPrompt = await buildResultPrompt(userMessage, jsonResult.response.toString());
                    const finalResult = await askOLLAMA(resultPrompt,OLLAMA_MODEL_FINAL_RESULT);
                    jsonResult = parseJSONString(finalResult);
                }
            } else {
                // PROCESS NORMAL PROMPT
                const selectedSkills = await retrieveSkills(userMessage, this.skills);
                const conversationMemories = this._getLastConversationMemories();
                const userMemories = await this.memoryRetriever.retrieve(userMessage)
                const prompt = await buildPrompt(userMessage, selectedSkills, conversationMemories);
                const result = await askOLLAMA(prompt);
                jsonResult = parseJSONString(result);

                if (jsonResult && jsonResult.skill) {

                    logMessage("Using skill: " + jsonResult.skill);

                    let skillResult = '';
                    const skill = this.skills.find(o => o.name === jsonResult.skill);
                    if (skill) {
                        const args = jsonResult.arguments ? jsonResult.arguments : {};
                        args._system = {
                            userMessage,
                            conversationMemories,
                            userMemories,
                        };
                        skillResult = await skill.run(args);
                    }

                    let type = typeof skillResult;
                    if (type === "object") {
                        const result = skillResult.result;
                        if (skillResult.summarize) {
                            const resultPrompt = await buildResultPrompt(userMessage, result);
                            const finalResult = await askOLLAMA(resultPrompt, OLLAMA_MODEL_FINAL_RESULT);
                            jsonResult = parseJSONString(finalResult);
                        } else {
                            jsonResult = {
                                response: result
                            }
                        }
                    } else {
                        const resultPrompt = await buildResultPrompt(userMessage, skillResult);
                        const finalResult = await askOLLAMA(resultPrompt, OLLAMA_MODEL_FINAL_RESULT);
                        jsonResult = parseJSONString(finalResult);
                    }
                } else {
                    // Use a conversational model
                    const chatPrompt = await buildChatPrompt(userMessage, conversationMemories, userMemories);
                    const chatResult = await askOLLAMA(chatPrompt, OLLAMA_MODEL_CHAT);
                    jsonResult = {
                        response: chatResult
                    }
                }
            }

            this.conversationMemories.push(
                "user: " + userMessage + "\n" + "assistant: " + jsonResult.response + "\n"
            );
            // Forget old memories:
            this._truncateConversationMemories();

            await this.memoryExtractor.run(userMessage);

            this.lastResponse = jsonResult.response;
        } catch(error) {
            logMessage("Agent error: " + error.message);
        }

        return jsonResult;
    }

    /**
     * Gets the last x memories.
     * @returns {[]} Memories.
     * @private
     */
    _getLastConversationMemories() {
        const qty = 5;
        if (this.conversationMemories.length > qty) {
            this.conversationMemories = this.conversationMemories.slice(-1 * qty);
        }
        return this.conversationMemories;
    }

    /**
     * Truncates the conversation history from the start.
     * @private
     */
    _truncateConversationMemories() {
        const MAX_MEMORIES = 100;
        if (this.conversationMemories.length >= MAX_MEMORIES) {
            this.conversationMemories = this.conversationMemories.slice(this.conversationMemories.length - MAX_MEMORIES, this.conversationMemories.length);
        }
    }
}