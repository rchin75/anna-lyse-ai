# Skill: write_idea_article

Description:
Expands a user-provided idea into a structured markdown article.

When to use:
ONLY use this skill if the user explicitly asks to:
- write about an idea
- expand an idea
- elaborate on an idea
- turn an idea into an article

Do NOT use when:
- The user asks to store or save something → use store_memory instead
- The user says "store this note"
- The user says "remember this"
- The user wants to save information without expanding it
- The user is casually mentioning an idea

Arguments:
- idea (string): The idea to expand into an article

Rules:
- If you are not 100% sure the user wants an expanded article, DO NOT use this skill
- Do not infer intent
- Do not use this skill for simple storage

Examples:

User: "I have an idea for a pizza with pineapple and chili"
→ DO NOT use the skill

User: "Store this idea: pizza with pineapple and chili"
→ DO NOT use the skill (use store_memory)

User: "Write an article about a pizza with pineapple and chili"
→ USE the skill

User: "Expand this idea: pizza with pineapple and chili"
→ USE the skill

Example output:
{
"skill": "write_idea_article",
"arguments": {
"idea": "Pizza with pineapple and chili"
}
}