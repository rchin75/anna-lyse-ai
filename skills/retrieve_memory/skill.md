# Skill: retrieve_memory

Description:
Retrieves stored notes, reminders, or events.

When to use:
Use when the user asks to view, list, or find stored information.

Trigger phrases include:
- "show my notes"
- "get my reminders"
- "what did I save"
- "list my events"

Arguments:
- memory_type (string, optional): One of ["note", "reminder", "event"]
- query (string, optional): Search term

Rules:
- Use memory_type if the user specifies it
- Use query if the user is searching for something specific
- If unclear, leave arguments empty

Examples:

User: "Show my notes"
{
"skill": "retrieve_memory",
"arguments": {
"memory_type": "note"
}
}

User: "What reminders do I have?"
{
"skill": "retrieve_memory",
"arguments": {
"memory_type": "reminder"
}
}

User: "Find my notes about AI"
{
"skill": "retrieve_memory",
"arguments": {
"memory_type": "note",
"query": "AI"
}
}