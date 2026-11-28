import YAML from "yaml";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ActionsRunner from "./actionsRunner.js";

/**
 * Builds a skill runner.
 * @param {string} yaml Skill YAML.
 * @param {{}} args Args from the handler.
 * @returns {Promise<ActionsRunner>}
 */
export default async function buildSkillRunner(yaml, args) {
    const specs = YAML.parse(yaml);

    const runner = new ActionsRunner();

    for (const action of specs.actions) {
        // Get the action instance.
        const instance = await instanciateAction(action.name, action.type);

        // Apply any specified attributes.
        if (action.attributes) {
            for (const [key, value] of Object.entries(action.attributes)) {
                if (key in instance) {
                    instance[key] = value;
                }
            }
        }

        // Apply any args mappings
        if (action.args) {
            for (const [key, value] of Object.entries(action.args)) {
                instance.addArgsMapping(key, interpolate(value, args));
            }
        }

        runner.addAction(instance);
    }

    return runner;
}

/**
 * Instanciates the action.
 * @param {string} name Action name.
 * @param {string} type Action type / class.
 * @returns {Promise<*>} The action.
 */
async function instanciateAction(name, type) {
    const actionType = "./actions/" +  lowerFirstLetter(type) + ".js";

    const modulePath = path.resolve(actionType);
    const moduleUrl = pathToFileURL(modulePath).href;

    const { default: ActionClass } = await import(moduleUrl);
    return new ActionClass(name);
}

/**
 * First letter to lower case.
 * @param {string} string Input string.
 * @returns {string} Result.
 */
function lowerFirstLetter(string) {
    return string.charAt(0).toLowerCase() + string.slice(1);
}

/**
 * Interpolates a template. It replaces {{ variable }} by the value of params.variable.
 * @param {string} template The template.
 * @param {{}}params Parameters object.
 * @returns {*}
 * @private
 */
function interpolate(template, params) {
    return template.replace(/\{\{([^}]+)\}\}/g, (_, path) => {
        const value = path.trim().split('.').reduce((obj, key) => obj?.[key], params);
        return value ?? `{{${path}}}`;
    });
}

// TEST
/*
(async  () => {
    const args = {prompt: "What do you know about my friends?"}
    const yaml = fs.readFileSync("./../skills/friends/skill.yaml", "utf8");
    const runner = await buildSkillRunner(yaml, args);
    const result = await runner.run(args);
    console.log(result);
})();
 */