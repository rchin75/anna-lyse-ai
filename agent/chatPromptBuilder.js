import fs from 'fs';
import { getLocalTimestamp } from './../llm-utils/timestamp.js'

/**
 * Builds a chat prompt.
 * @param {string} userMessage User message.
 * @param {Array<string>} conversationMemories Conversation memories.
 * @param {{}} userMemories User memories.
 * @returns {Promise<string>}
 */
export async function buildChatPrompt(userMessage, conversationMemories, userMemories) {
    let prompt = '';

    const identity = fs.readFileSync (
        `./config/identity.md`,
        "utf8"
    );

    const chatPrompt = fs.readFileSync (
        `./config/chatPrompt.md`,
        "utf8"
    );

    const timestamp = getLocalTimestamp();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const d = new Date();
    const dayOfTheWeek = days[d.getDay()];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = months[d.getMonth()];

    const conversationHistory = conversationMemories.join('\n');

    let userProfile = '';
    for (const memory of userMemories) {
        userProfile += "- " + memory.type + ": " + memory.content + "\n"
    }

    prompt += identity + "\n";
    prompt += chatPrompt + "\n";
    prompt += `
    
    CURRENT DATE AND TIME:
    Datetime: ${timestamp}
    Day of the week: ${dayOfTheWeek}
    Month: ${month}
    
    USER PROFILE:
    ${userProfile}
    
    CONVERSATION HISTORY:
    ${conversationHistory}
    
    USER REQUEST:
    ${userMessage}
    `;

    return prompt;
}