import { readWebpage } from "../../llm-utils/read-webpage-util.js";
import fs from "fs";
import path from "path";
import { isValidFilename, validateFilenameExtension } from '../../llm-utils/validation.js';
import { getLocalTimestamp } from "../../llm-utils/timestamp.js";
import { askOLLAMA} from "../../llm-utils/ollama-util.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const OLLAMA_MODEL_FACTS = process.env.OLLAMA_MODEL_FACTS ? process.env.OLLAMA_MODEL_FACTS : "qwen3:1.7b";
const RESUME_FOLDER = process.env.RESUME_FOLDER ? process.env.RESUME_FOLDER : "./test-data/resume";

import { logMessage } from "../../index.js";

export async function run(args) {
    if (args) {
        logMessage("write_resume: " + JSON.stringify(args));
    } else {
        logMessage("write_resume: no args provided");
    }
    let result = "";
    try {
        // First determine the job description.
        const url = args && args.url ? args.url : null;
        let description = args && args.description ? args.description : null;
        if (url) {
            description = await getJobDescription(url);
        }

        // Extract job requirements
        let jobRequirements = null;
        if (description && description.trim().length > 0) {
            jobRequirements = await extractJobRequirements(description);
        }

        // Write CV
        const resumeFilePath = await writeResume(jobRequirements);

        result = "Resume written to: " + resumeFilePath;

    } catch (err) {
        return "Failed to write resume: " + err.message;
    }

    return {
        result,
        summarize: false,
    };
}

/**
 * Gets the job description.
 * @param {string} url URL or filename.
 * @returns {Promise<*>} Job description.
 */
async function getJobDescription(url) {
    logMessage("write_resume: get job description");
    let text = null;
    if (!url.trim().startsWith("http")) {
        const filename = url.trim();
        if (isValidFilename(filename) && validateFilenameExtension(filename, ["txt","md"])) {
            const fullPath = path.resolve(RESUME_FOLDER, filename);
            if (fs.existsSync(fullPath)) {
                text = fs.readFileSync(fullPath, "utf8");
            } else {
                throw 'File not found.';
            }
        } else {
            throw "Not a valid file name or file type.";
        }
    } else {
        text = await readWebpage(url);
    }
    return text;
}

/**
 * Extracts the job requirements.
 * @param {string} jobDescription Job description.
 * @returns {Promise<string>} Job requirements.
 */
async function extractJobRequirements(jobDescription) {
    logMessage("write_resume: extract job requirements");
    let result = "";
    try {
        const prompt = `
        Analyse the job description and extract:
        
        1. Top 10 required skills
        2. Leadership expectations
        3. Strategic responsibilities
        4. Keywords important for ATS
        5. Success metrics mentioned
        
        Return structured bullet points.
        
        Do not invent facts. Do not ask follow up questions.
        
        # Job Description: #
        ${jobDescription}
        `;

        result = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);

    } catch (error) {
        logMessage("Could not extract job requirements.");
    }

    return result;
}

/**
 * Writes the resume.
 * @param jobRequirements Job requirements.
 * @returns {Promise<string>} The file to which the resume was written.
 */
async function writeResume(jobRequirements) {
    logMessage("write_resume: write resume");
    // Read the about-me.md file
    let aboutMe = null;
    const aboutFilename = "about-me.md";
    const fullPath = path.resolve(RESUME_FOLDER, aboutFilename);
    if (fs.existsSync(fullPath)) {
        aboutMe = fs.readFileSync(fullPath, "utf8");
    } else {
        throw 'File not found.';
    }

    const prompt = `
ROLE
You are an expert executive resume writer specializing in Senior Manager, Director, and VP level roles.

IMPORTANT:
Your response MUST strictly follow the required output format.
Do NOT include any explanations, introductions, notes, or follow-up questions.
Do NOT say phrases like "Here is your CV" or similar.
Do NOT add commentary before or after the CV.

If you include anything outside the required format, the output is INVALID.

TASK
Create a tailored CV that maximizes my chances of being selected for an interview.

OBJECTIVES
- Align my experience with the job description
- Emphasize leadership, strategy, and business impact
- Highlight measurable achievements
- Use concise executive language
- Optimize for ATS systems

INPUTS
*JOB REQUIREMENTS*

${jobRequirements}

*ABOUT ME*

${aboutMe}

CONSTRAINTS
- Focus on achievements, not responsibilities
- Quantify impact when possible. Only using quantifiable metrics that were provided in about me.
- Use executive tone
- Keep CV length between 1–2 pages
- Prioritize information relevant to the job description

--------------------------------
OUTPUT FORMAT (STRICT)

+++
title="SHORT_TITLE_BASED_ON_JOB_REQUIREMENTS"
company="SEE_JOB_REQUIREMENTS"
role="SEE_JOB_REQUIREMENTS"
+++

# {{full_name}}

{{street_address}}, {{postal_code}} {{city}}, {{country}}
{{phone}} · {{email}} · {{date_of_birth}}

# Executive Summary
<4–5 lines>

# Core Competencies
- item
- item

# Professional Experience
## Company – Role – Dates
- Achievement (Action + Context + Measurable Result)
- Achievement
- Achievement

## Company – Role – Dates
- Achievement
- Achievement

# Education
## Degree – Institution
- Achievement

## Degree – Institution
- Achievement

# Skills
- Grouped skills

# Interests
- Item

--------------------------------

RULES

- Use concise executive language
- Focus on measurable impact
- Use bullet points for achievements
- Do NOT invent information
- Do NOT include explanations
- Do NOT include notes
- Do NOT include any text outside the defined sections

FACTUALITY RULES (STRICT)

- Use ONLY information explicitly provided in the input
- DO NOT invent metrics, numbers, percentages, or results
- DO NOT estimate or approximate values
- If a measurable result is not provided, rewrite the achievement WITHOUT adding numbers
- NEVER fabricate business impact

If you violate these rules, the output is INVALID

    `;

    const resume = await askOLLAMA(prompt, OLLAMA_MODEL_FACTS);

    const timestamp = getLocalTimestamp();
    let filename = extractTitleAsFilename(resume, "cv", timestamp);
    if (!filename || (filename.length < 5)) {
        filename = `resume-${timestamp}.md`;
    }

    const fullResumePath = path.resolve(RESUME_FOLDER, filename);
    fs.writeFileSync(fullResumePath, resume);

    return fullResumePath;

}

/**
 * Extracts a filename from the title.
 * @param {string} articleText The text.
 * @param {string} prefix Prefix.
 * @param {string} [timestamp] Optional timestamp.
 * @returns {string|null} Filename.
 */
function extractTitleAsFilename(articleText, prefix = "", timestamp) {
    // Match title='...'
    const match = articleText.match(/title\s*=\s*['"]([^'"]+)['"]/i);
    if (!match) return null;

    const title = match[1];

    // Convert title to a safe filename
    let filename = (prefix && prefix.length>0) ? `${prefix}-` : "";
    filename += title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\s-]/g, '') // remove invalid chars
            .replace(/\s+/g, '-')         // spaces -> hyphens
            .replace(/-+/g, '-')          // collapse multiple hyphens

    if (timestamp) {
        filename += `-${timestamp}`;
    }
    filename += ".md";

    return filename;
}