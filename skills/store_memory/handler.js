import { logMessage} from "../../index.js";
import runHandler from "../../actions/yamlSkillHandler.js";

/**
 * Runs the handler.
 * @param args Input arguments.
 * @returns {Promise<{result: *, summarize: boolean}>} Result object.
 */
export async function run(args) {
    return runHandler(args, "./skills/store_memory/skill.yaml", logMessage);
}