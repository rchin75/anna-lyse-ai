import { logMessage } from "../index.js";

/**
 * Sanitizes and parses a JSON string.
 * @param jsonString A JSON string.
 * @returns {Object} A JSON object.
 */
export function parseJSONString(jsonString) {
    let json = jsonString.trim();

    if (json.startsWith("```")) {
        json = json.substring(3, json.length);
    }

    if (json.endsWith("```")) {
        json = json.substring(0, json.length-3);
    }

    if ((!json.trim().startsWith('{')) && !json.trim().startsWith('[')) {
        const i1 = json.indexOf('{');
        const i2 = json.indexOf('[');

        let i = 0;
        if ((i1 < 0) && (i2 >= 0)) {
            i = i2;
        } else if ((i1 >= 0) && (i2 < 0)) {
            i = i1;
        } else if ((i1 >= 0) && (i2 >= 0)) {
            i = Math.min(i1, i2);
        }

        json = json.substring(i, json.length);
    }

    try {
        json = safeParse(json);
    } catch (e) {
        logMessage("Invalid JSON response: " + json);
        logMessage(" Original jsonString: \"" + jsonString + "\"");
    }

    return json;
}

/**
 * Safe parse JSON.
 * @param {string} jsonString JSON string.
 * @returns {any} JSON.
 */
function safeParse(jsonString) {
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        // Try removing escaped quotes.
        const cleaned = jsonString.replace(/\\"/g, '"');
        return JSON.parse(cleaned);
    }
}