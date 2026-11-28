import { chromium } from "playwright";
import axios from "axios";
import { JSDOM } from "jsdom";
import { Readability} from "@mozilla/readability";
import { logMessage} from "../index.js";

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
 * Reads a webpage
 * @param {string} url URL.
 * @returns {Promise<string>} Contents.
 */
export async function readWebpage(url) {

    let text = '';

    const USE_PLAYRIGHT = true;
    if (USE_PLAYRIGHT) {
        text = await readPage(url)
    } else {
        text = await fetchArticle(url);
    }

    return text;
}