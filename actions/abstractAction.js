import ActionsRunner from "./actionsRunner.js";

export default class AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        this.name = name;
        /**
         * @type {ActionsRunner}
         */
        this.actionsRunner = null;

        // Map of key-value, argName : inputName
        this.argsMapping = new Map();
    }

    /**
     * Destructor.
     */
    destroy() {
        this.actionsRunner = null;
    }

    /**
     * Sets the actionsRunner.
     * @param {ActionsRunner} actionsRunner
     */
    setActionsRunner(actionsRunner) {
        this.actionsRunner = actionsRunner;
    }

    /**
     * Adds an arg to input mapping.
     * @param {string} argName Argument name.
     * @param {string} inputName Input name.
     */
    addArgsMapping(argName, inputName) {
        this.argsMapping.set(argName, inputName);
    }

    /**
     * Runs the action.
     * @param {{}} input Input arguments.
     * @return {{}} Result object.
     */
    async run(input) {
        const args = {}

        if (this.argsMapping.size > 0) {
            for (const [argName, inputParam] of this.argsMapping) {
                let inputName = null;
                if ((typeof inputParam === 'string') && (inputParam.startsWith('{')) && (inputParam.endsWith('}'))) {
                    inputName = inputParam.substring(1, inputParam.length - 1);
                    if (inputName !== '_') {
                        if (input.hasOwnProperty(inputName)) {
                            // Assign an input attribute.
                            // Note: if a variable exists with the same name then it will be ignored.
                            args[argName] = input[inputName];
                        } else if (this.actionsRunner.variables.has(inputName)) {
                            // Assign a variable.
                            args[argName] = this.actionsRunner.variables.get(inputName);
                        } else {
                            // Assign null when there is no match.
                            args[argName] = null;
                        }
                    } else {
                        // When input name = _ (underscore) then we simply assign the full input.
                        args[argName] = input;
                    }
                } else {
                    // Input parameter value directly provided.
                    args[argName] = inputParam;
                }
            }
        } else {
            // The default argument taking the full input of the previous action.
            args['$'] = input;
        }

        let result = null;
        let error = null;
        try {
            result = await this.handler(args);
        } catch (err) {
            error = err;
        }

        return {result, error}
    }

    /**
     * Implementation of the action.
     * @param {{}} args Arguments.
     * @returns {Promise<?>}
     */
    async handler(args) {
        // To be implemented by classes that inherit.
        return null;
    }
}