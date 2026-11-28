import fs from 'fs';

/**
 * Builds the prompt.
 * @param {string} userMessage The user's message.
 * @param {Array} skills The available skills.
 * @param {Array<string>} conversationMemories Conversation memories.
 * @returns {Promise<string>} The prompt.
 */
export async function buildPrompt(userMessage, skills, conversationMemories) {
    let prompt = '';

    const identity = fs.readFileSync (
        `./config/identity.md`,
        "utf8"
    );

    const skillProcessing = fs.readFileSync (
        `./config/skillProcessing.md`,
        "utf8"
    );

    const skillDocs = skills.map(s => s.doc).join("\n\n");

    const conversationHistory = conversationMemories.join('\n');

    prompt += identity;
    prompt += skillProcessing;
    prompt += `
    
    AVAILABLE SKILLS:
    ${skillDocs}
    
    CONVERSATION HISTORY:
    ${conversationHistory}
    
    USER REQUEST:
    ${userMessage}
    `;

    return prompt;
}

/**
 * Builds the results prompt, to get an answer after a skill was applied.
 * @param {string} userMessage The original message from the user.
 * @param {string} skillResult The answer from applying the skill.
 * @returns {Promise<string>} The prompt.
 */
export async function buildResultPrompt(userMessage, skillResult) {
    let prompt = '';

    const identity = fs.readFileSync (
        `./config/identity.md`,
        "utf8"
    );

    prompt += identity;

    prompt += `
        
        Use the skill result to answer the user.
        
        Rules:
        - Do not invent information.
        - Only use the skill result.
        - If the skill failed, explain that to the user.
        
        User request:
        ${userMessage}
        
        Skill result:
        ${skillResult}
        
        Return JSON:
        
        {
        "response": "..."
        }

        Replace ... with the response text.
    `;
    return prompt;
}