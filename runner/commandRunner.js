import {parseArgumentsString} from "../llm-utils/parse-args-util.js";
import {speakOgg} from "../llm-utils/speak.js";

/**
 * Runs a command.
 */
export class CommandRunner {
    constructor(skills, cronJobs) {
        this.skills = skills;
        this.cronJobs = cronJobs;
    }

    /**
     * Runs the specified command.
     * @param {string} command The comand to run.
     * @param {string} lastResponse The last reponse from the agent.
     * @returns {Promise<{response: string}>} Result.
     */
    async run(command, lastResponse) {
        try {
            let result = '';
            let attachment = null;

            const cmd = command.trim().split(" ")[0];
            switch (cmd) {
                case "/help":
                    result = this._getHelpText();
                    break;
                case "/run":
                    const skillCommand = command.substring(5, command.length).trim();
                    result = await this._runSkill(skillCommand);
                    break;
                case "/list":
                    const arg = command.substring(cmd.length, command.length).trim();
                    if (arg === "skills") {
                        result = this._listSkills();
                    } else if (arg === "crons") {
                        result = this._listCRONJobs();
                    }
                    break;
                case "/speak":
                    if (lastResponse && lastResponse.trim() !== "") {
                        // TODO use speakOgg and pass the file location as attment to XMPP clients.
                        const outputFile = await speakOgg(lastResponse);
                        result = "Link to spoken text: " + outputFile;
                        attachment = outputFile;
                    }
                    break;
                case "/bye":
                    process.exit(0);
                    break;
                default:
                    result = "Invalid command '" + cmd + "'";
            }


            return {
                response: result,
                attachment: attachment
            }
        } catch (error) {
            return {
                response: "Error: " + error
            }
        }
    }

    /**
     * Gets the help text.
     * @returns {string}
     * @private
     */
    _getHelpText() {
        return `
Available commands are:
/help
/list skills
/list crons
/run SKILL ARGUMENTS
/speak
/bye
        `
    }

    /**
     * Lists all available skills.
     * @returns {string} Skills.
     * @private
     */
    _listSkills() {
        let result = "Available skills:\n";
        for (const skill of this.skills) {
            result += `- ${skill.name}\n`;

        }
        return result;
    }

    /**
     * Lists the CRON jobs.
     * @returns {string} CRON jobs.
     * @private
     */
    _listCRONJobs() {
        let result = "CRON jobs:\n";
        for (const job of this.cronJobs) {
            if (job.enabled) {
                result += `- ${job.name} : ${job.schedule} \n`;
            } else {
                result += `- ${job.name} : ${job.schedule} - disabled\n`;
            }

        }

        return result;
    }

    /**
     * Runs a skill.
     * @param {string} skillCommand Skill command.
     * @returns {Promise<string>} Result.
     * @private
     */
    async _runSkill(skillCommand) {
        const skillName = skillCommand.trim().split(" ")[0];
        let skillResult = '';
        const skill = this.skills.find(o => o.name === skillName);

        if (skill) {

            const argsString = skillCommand.substring(skillName.length, skillCommand.length).trim();
            const args = parseArgumentsString(argsString);

            skillResult = await skill.run(args);
        }
        return skillResult;
    }
}
