import { chromium} from "playwright";
import axios from "axios";
import { JSDOM } from "jsdom";
import { Readability} from "@mozilla/readability";
import { logMessage} from "../../index.js";
import { askOLLAMA} from "../../llm-utils/ollama-util.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";

let browser;
async function getBrowser() {
    if (!browser) {
        browser = await chromium.launch({ headless: false });
    }
    return browser;
}

/**
 * Search the web for relevant URLs.
 * @param {string} query Search query.
 * @returns {Promise<*[]>} An array of URLs.
 */
async function search(query) {
    let links = [];
    try {
        const browser = await getBrowser();
        const page = await browser.newPage();

        await page.goto("https://duckduckgo.com/");
        await page.fill("textarea[name='q']", query);
        await page.keyboard.press("Enter");

        await page.waitForSelector("[data-testid='result-title-a']");

        links = await page.$$eval(
            "[data-testid='result-title-a']",
            els => els.slice(0, 3).map(e => e.href)
        );

        await page.close();
    } catch (error) {
        logMessage("Failed to get browser");
    }

    return links;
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
        return article?.textContent?.slice(0, 12000) || "";

    } catch (error) {
        logMessage("Error loading article", url);
        return "";
    }
}

/**
 * Summarize the result based on the question that was asked.
 * @param {string} question The question.
 * @param {[]} sources Source data, the articles.
 * @returns {Promise<string>} Summarized answer.
 */
async function summarize(question, sources) {
    logMessage("Summarize");

    const content = sources
        .map((s, i) => `Source ${i + 1}:\n${s}`)
        .join("\n\n");

    const prompt = `
    Answer the question using the provided web sources.
    
    Question:
    ${question}
    
    Sources:
    ${content}
    
    Write a concise answer summarizing the information.
    `;

    const response = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);

    //logMessage(response);

    return response;
}

/**
 * Runs the handler.
 * @param args
 * @returns {Promise<string>}
 */
export async function run(args) {
    const { query } = args

    logMessage("Searching the Web: " + query);
    const urls = await search(query);

    const USE_PLAYRIGHT = true;
    const pages = []
    for (const url of urls) {

        let text = '';
        if (USE_PLAYRIGHT) {
            text = await readPage(url)
        } else {
            text = await fetchArticle(url);
        }

        if (text) {
            pages.push(text);
        }
    }

    const result = await summarize(query, pages);

    return {
        result,
        summarize: false,
    };
}