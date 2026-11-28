import buildSkillRunner from "./skillRunner.js";
import fs from "fs";

/**
 * Runs the handler.
 * @param {{}} args Input arguments.
 * @param {string} yamlFilePath YAML file path.
 * @param {Object} logger Logger, i.e. logMessage - function.
 * @returns {Promise<{result: *, summarize: boolean}>} Result object.
 */
export default async function runHandler(args, yamlFilePath, logger) {
    const yaml = fs.readFileSync(yamlFilePath, "utf8");
    const runner = await buildSkillRunner(yaml, args);
    const { finalResult, finalError } = await runner.run(args)
    runner.destroy();

    if (finalError && finalError.length > 0) {
        logger(finalError);
    }

    return {
        result: finalResult,
        summarize: false,
    };
}