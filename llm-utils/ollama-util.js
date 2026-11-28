import { Ollama} from "ollama";
import dotenv from "dotenv";
//import {logMessage} from "../index.js";

dotenv.config({quiet: true});

const OLLAMA_URL = process.env.OLLAMA_URL ? process.env.OLLAMA_URL : "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ? process.env.OLLAMA_MODEL : "qwen3:1.7b";

const ollama = new Ollama({
    url: OLLAMA_URL,
})

/**
 * Asks Ollama model and waits for the answer.
 * @param {string} prompt The prompt.
 * @param {string} [model] Optional model name.
 * @returns {Promise<string>} The response from the model.
 */
export async function askOLLAMA(prompt, model) {
    let result = "";
    try {
        const response = await ollama.generate({
            prompt,
            model: model ? model : OLLAMA_MODEL,
            stream: false
        });

        result = response.response.toString();
    } catch (error) {
        console.error(error);
        //logMessage("askOLLAMA error: " + error.message);
        //logMessage("askOLLAMA model: " + OLLAMA_MODEL);
    }
    return result;
}
