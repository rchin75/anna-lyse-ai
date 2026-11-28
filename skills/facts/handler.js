import { askOLLAMA } from "../../llm-utils/ollama-util.js";
import { logMessage } from "../../index.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";

export async function run(args) {
    const { fact_request } = args

    logMessage("fact_request: " + fact_request);

    const prompt = `
        Formulate a short answer using the following prompt:
        
        ${fact_request}
    `;

    const response = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);

    return response;
}