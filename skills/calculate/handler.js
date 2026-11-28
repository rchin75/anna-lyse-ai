import { evaluate } from "mathjs";
import { logMessage } from "../../index.js";

export async function run(args) {

    const { math_expression } = args

    try {
        const result = evaluate(math_expression);
        logMessage(math_expression + " => " + result);

        return math_expression + "=" + result;
    } catch (err) {
        logMessage("Invalid expresssion: " + math_expression);
        return "Invalid mathematical expression: " + math_expression;
    }
}