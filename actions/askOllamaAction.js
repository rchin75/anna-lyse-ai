import AbstractAction from "./abstractAction.js";
import {askOLLAMA} from "../llm-utils/ollama-util.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";

/**
 * Action to ask Ollama.
 */
export default class AskOllamaAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
    }

    /**
     * Sets a variable.
     * @param {{}} args {prompt}
     * @returns {Promise<?>} The answer.
     */
    async handler(args){
        const prompt = args.prompt;

        let result = "";
        if (prompt && prompt.trim().length > 0) {
            result = await askOLLAMA(prompt,OLLAMA_MODEL_FACTS);
        } else {
            throw "Prompt not set";
        }

        return result;
    }

}