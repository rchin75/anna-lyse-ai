import { chromium} from "playwright";
import axios from "axios";
import { JSDOM } from "jsdom";
import { Readability} from "@mozilla/readability";
import fs from "fs";
import path from "path";
import { isValidFilename, validateFilenameExtension } from '../../llm-utils/validation.js';
import { logMessage} from "../../index.js";
import { askOLLAMA} from "../../llm-utils/ollama-util.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";
const SHARED_FOLDER = process.env.SHARED_FOLDER ? process.env.SHARED_FOLDER : "./test-data";

let browser;
async function getBrowser() {
    if (!browser) {
        browser = await chromium.launch({ headless: false });
    }
    return browser;
}

/**
 * Reads a webpage.
 * @param {string} url Page URL.
 * @returns {Promise<string>} Page text.
 */
async function readPage(url) {
    try {
        logMessage("readPage: " + url);

        const browser = await getBrowser();
        const page = await browser.newPage();

        await page.goto(url, { waitUntil: "domcontentloaded" });

        const text = await page.evaluate(() => document.body.innerText);

        await page.close();

        return text.slice(0, 10000);
    } catch(error) {
        logMessage("Error loading article", url);
        return "";
    }
}

/**
 * Fetches an article from the specified URL.
 * @param {string} url A URL.
 * @returns {Promise<string|string|string>} Article text.
 */
async function fetchArticle(url) {
    try {
        logMessage("fetchArticle: " + url);

        const html = (await axios.get(url, {
            timeout: 10000,
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        })).data;

        const dom = new JSDOM(html, { url });
        const reader = new Readability(dom.window.document);
        const article = reader.parse();
        return article?.textContent?.slice(0, 10000) || "";

    } catch (error) {
        logMessage("Error loading article", url);
        return "";
    }
}

/**
 * Summarize.
 * @param {[]} sources Source data, the articles.
 * @returns {Promise<string>} Summarized answer.
 */
async function summarize(sources) {
    logMessage("Summarize");

    const content = sources
        .map((s, i) => `Source ${i + 1}:\n${s}`)
        .join("\n\n");

    const prompt = `
    Write a concise summary of the information below.
   
    ${content}
    `;

    const response = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);

    //logMessage(response);

    return response;
}

/**
 * Gets a prompt for summaring the conversation history.
 * @param {{}} args Skill args.
 * @returns {string} Prompt.
 */
function getConversationHistoryPrompt(args) {
    let prompt = "";
    prompt += "Rules for writing the summary:\n";
    prompt += "- Focus the summary on the more recent part of the conversation\n";
    prompt += "\n\n";
    prompt += "Conversation history from the oldest to the most recent messages:\n"
    prompt += args._system.conversationMemories.join('\n\n');
    return prompt;
}

/**
 * Runs the handler.
 * @param args
 * @returns {Promise<string>}
 */
export async function run(args) {
    const { source_type, url, filename } = args

    logMessage("Summarizing: " + url);

    let text = '';

    if ((source_type === 'file') && filename) {
        const filename1 = filename.trim();
        if (isValidFilename(filename1) && validateFilenameExtension(filename1, ["txt","md"])) {
            const fullPath = path.resolve(SHARED_FOLDER, filename1);
            if (fs.existsSync(fullPath)) {
                text = fs.readFileSync(fullPath, "utf8");
            } else {
                text = 'File not found.';
            }
        } else {
            text = "Invalid file name: " + filename1;
        }
    } else if ((source_type === 'url') && url) {
        const USE_PLAYRIGHT = true;
        if (USE_PLAYRIGHT) {
            text = await readPage(url)
        } else {
            text = await fetchArticle(url);
        }
    } else {
        // Summarize the conversation.
        text = getConversationHistoryPrompt(args);
    }

    const result = await summarize([text]);

    return {
        result,
        summarize: false,
    };
}