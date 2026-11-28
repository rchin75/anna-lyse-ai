import { askOLLAMA } from "../../llm-utils/ollama-util.js";
import fs from "fs";
import path from "path";
import { logMessage } from "../../index.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";
const IDEAS_FOLDER = process.env.IDEAS_FOLDER ? process.env.IDEAS_FOLDER : "./test-data";

/**
 * Stores a great idea.
 * @param args Input args.
 * @returns {Promise<{result: string, summarize: boolean}>}
 */
export async function run(args) {

    const {idea} = args
    logMessage('store_idea');

    let result = 'The following idea was stored: ' + idea;

    const date = new Date();
    const formattedDate = date.toISOString();

    let prompt = `
    Write a short article about the following idea. 
    Use this exact format for the article:
    
    +++
    date = '${formattedDate}'
    draft = false
    title = 'IDEA_TITLE'
    +++
    
    ## The Idea ##
    ${idea}
    
    ## Supporting evidence ##
    ... format as a bullet list
    
    ## Why this is a great idea ##
    ... format as a bullet list
    
    ## Possible disadvantages to consider ##
    ... format as a bullet list
    
    ## Conclusions ##
    ...
    
    `;

    const response = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);
    logMessage(response);

    let filename = extractTitleAsFilename(response);
    if (!filename) {
        result = "Failed to store idea: invalid filename";
    }

    const fullPath = path.resolve(IDEAS_FOLDER, filename);

    try {
        if (!fs.existsSync(fullPath)) {
            fs.writeFileSync(fullPath, response);
            result += "\nFile: " + filename;
            logMessage("Idea stored in: " + fullPath);
        } else {
            result = "Failed to store idea in: " + fullPath;
            logMessage("File already exists: " + fullPath);
        }
    } catch (error) {
        result = "Failed to store idea in: " + fullPath;
        logMessage("Failed to store idea in: " + fullPath);
    }

    return {
        result,
        summarize: false,
    };
}

/**
 * Extracts a filename from the title.
 * @param {string} articleText The text.
 * @returns {string|null} Filename.
 */
function extractTitleAsFilename(articleText) {
    // Match title='...'
    const match = articleText.match(/title\s*=\s*['"]([^'"]+)['"]/i);
    if (!match) return null;

    const title = match[1];

    // Convert title to a safe filename
    const filename = title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\s-]/g, '') // remove invalid chars
            .replace(/\s+/g, '-')         // spaces -> hyphens
            .replace(/-+/g, '-')          // collapse multiple hyphens
        + ".md";

    return filename;
}