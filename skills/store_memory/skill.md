# Skill: store_memory

Description:
Stores a note, reminder, or event provided by the user.

When to use:
ONLY use this skill if the user explicitly asks to store, save, or remember something.

The user MUST include phrases like:
- "store this"
- "save this"
- "remember this"
- "add this"

Do NOT use when:
- The user is just discussing something
- The user is brainstorming
- The user is asking questions
- The user did not explicitly request storing

Arguments:
- memory_type (string): One of ["note", "reminder", "event"]
- title (string): A short title
- content (string): The main content
- due_date_raw (string, optional): For reminders
- start_date_raw (string, optional): For events
- end_date_raw (string, optional): For events

Rules:
- If you are not 100% sure, DO NOT use this skill
- Do not infer intent
- Do not invent dates or times

Examples:

User: "I have an idea for a project"
→ DO NOT use

User: "Store this note: research vector databases"
{
"skill": "store_memory",
"arguments": {
"memory_type": "note",
"title": "research vector databases"
"content": "Research vector databases"
}
}

User: "Remind me tomorrow at 9am to call John"
→ (only if phrased as explicit save, otherwise DON'T)

User: "Save this reminder: call John tomorrow at 9am"
{
"skill": "store_memory",
"arguments": {
"memory_type": "reminder",
"title": "call john"
"content": "Call John",
"due_date_raw": "tomorrow at 9am"
}
}

User: "Save this event: important meeting tomorrow from 10am to 11am"
{
"skill": "store_memory",
"arguments": {
"memory_type": "event",
"title": "meeting",
"content": "important meeting",
"start_date_raw": "tomorrow at 10am",
"end_date_raw": "tomorrow at 11am"
}
}