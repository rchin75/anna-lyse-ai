# Skill: write_resume

Description:
Write a resume for the user.

When to use:
Use this skill when the user asks to write or update his resume or CV.

Arguments:
- url : (optional) URL, filename of a job description to use. Only use if provided by the user.
- description : (optional) a description of the job the user applies to. Only use if provided by the user.

Examples:

{
"skill": "write_resume"
"arguments": {
    url:"https://some-employer.com/vacancies/id12345" 
}
}

{
"skill": "write_resume"
"arguments": {
    url:"job-description.md" 
}
}

{
"skill": "write_resume"
"arguments": {
    "description": "Director IT with 20 years of experience ..." 
}
}

Or if no URL, filename or description was provided:

{
"skill": "write_resume"
"arguments": {
}
}

