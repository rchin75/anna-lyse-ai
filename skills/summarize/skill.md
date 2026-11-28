# Skill: summarize

Description:
Summarizes a website, article, text file, or the conversation history.

When to use:
Use when the user asks to summarize:
- a website or article
- a file
- the conversation

Arguments:
- source_type (string): One of ["url", "file", "conversation"]
- url (string, optional): Only if source_type is "url"
- filename (string, optional): Only if source_type is "file"

Rules:
- Choose source_type based on the user's request
- Only include url if the user explicitly provided a URL
- Only include filename if the user explicitly provided a filename
- If summarizing the conversation, set source_type to "conversation" and do not include url or filename
- Never create or guess URLs or filenames
- Never use placeholders like "conversation_history.txt" or similar
- If no source is provided, assume the user means the conversation

Examples:

User: "Summarize this article https://example.com/news"
{
"skill": "summarize",
"arguments": {
"source_type": "url",
"url": "https://example.com/news"
}
}

User: "Summarize notes.txt"
{
"skill": "summarize",
"arguments": {
"source_type": "file",
"filename": "notes.txt"
}
}

User: "Summarize what we discussed"
{
"skill": "summarize",
"arguments": {
"source_type": "conversation"
}
}

