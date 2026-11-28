import fs from "fs";
import { embed, cosineSimilarity } from "../llm-utils/embed.js";

/**
 * Loads the skills.
 * @returns {Promise<*[]>} An array of skills.
 */
export async function loadSkills() {
  const skillDirs = fs.readdirSync("./skills")
  const skills = []

  for (const dir of skillDirs) {
    const md = fs.readFileSync(
      `./skills/${dir}/skill.md`,
      "utf8"
    )

    const handler = await import(
      `../skills/${dir}/handler.js`
    )

    const name = md.match(/# Skill:\s*(.*)/)[1].trim()

    const argumentsIndex = md.toLowerCase().indexOf("arguments:");
    let skillDescription = md;
    if (argumentsIndex > 0) {
      skillDescription = skillDescription.substring(0, argumentsIndex);
    }

    const embedding = await embed(skillDescription);

    skills.push({
      name,
      doc: md,
      run: handler.run,
      embedding: embedding
    })
  }

  return skills
}

/**
 * Gets the top 3 skills.
 * @param {string} userMessage The user's message.
 * @param {Array} skills All skills.
 * @returns {Promise<*>} The top 3 skills to use.
 */
export async function retrieveSkills(userMessage, skills) {

  const threshold = 0.6;
  const maxSkills = 3;
  const minSkills = 1; // fallback minimum
  const margin = 0.1; // How far apart the top skills can lie

  const userEmbedding = await embed(userMessage);

  const scored = skills.map(s => ({
    ...s,
    score: cosineSimilarity(userEmbedding, s.embedding)
  }));

  // 0. Filter on intent
  let intended = scored;
  const intent = detectIntent(userMessage);
  if (intent === 'store') {
    intended = scored.filter((s => s.name.includes("store")));
  } else if (intent === 'retrieve') {
    intended = scored.filter((s => s.name.includes("retrieve")));
  } else if (intent === 'calculate') {
    intended = scored.filter((s => s.name.includes("calculate")));
  } else if (intent === 'summarize') {
    intended = scored.filter((s => s.name.includes("summarize")));
  } else if (intent === 'write') {
    intended = scored.filter((s => s.name.includes("write")));
  }

  // 1. Sort all skills
  const sorted = intended.sort((a, b) => b.score - a.score);

  // 2. Filter by threshold and margin
  const topScore = sorted[0].score;
  const aboveThreshold = sorted.filter(s =>
      s.score >= threshold &&
      (topScore - s.score) <= margin
  );

  // 3. If we have good matches → use them
  if (aboveThreshold.length > 0) {
    return aboveThreshold.slice(0, maxSkills);
  }

  // 4. Fallback → return top N anyway (prevents empty result)
  return sorted.slice(0, minSkills);
}

/**
 * Simple version to extract the user's intent.
 * @param {string} msg The user message.
 * @returns {string}
 */
function detectIntent(msg) {
  if (/store|save|remember/i.test(msg)) return "store";
  if (/show|retrieve|list|recall/i.test(msg)) return "retrieve";
  if (/calculate|compute/i.test(msg)) return "calculate";
  if (/summarize|summarise|retell/i.test(msg)) return "summarize";
  if (/write|compose|publish/i.test(msg)) return "write";
  if (/get/i.test(msg)) return "get";
  if (/\?/.test(msg)) return "ask";
  return "chat";
}