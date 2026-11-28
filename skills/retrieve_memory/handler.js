import runHandler from "../../actions/yamlSkillHandler.js";
import { logMessage} from "../../index.js";

/**
 * Runs the handler.
 * @param args Input arguments.
 * @returns {Promise<{result: *, summarize: boolean}>} Result object.
 */
export async function run(args) {
    return runHandler(args, "./skills/retrieve_memory/skill.yaml", logMessage);
}