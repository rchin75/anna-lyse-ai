export default class ActionsRunner {
    /**
     * Constructor.
     */
    constructor() {
        /**
         * @type {AbstractAction[]}
         */
        this.actions = [];

        /**
         * @type {Map<string, any>} Map of variable name, variable value.
         */
        this.variables = new Map();
    }

    /**
     * Destructor.
     */
    destroy() {
        for (const action of this.actions) {
            action.destroy();
        }
        this.actions = [];
    }

    /**
     * Adds an action.
     * @param {AbstractAction} action The action to add.
     */
    addAction(action) {
        action.setActionsRunner(this);
        this.actions.push(action);
    }

    /**
     * Runs the actions.
     * @param args Arguments.
     * @returns {Promise<string>} The final result.
     */
    async run(args) {
        let finalResult = "";
        let finalError = null;
        let input = args;

        for (const action of this.actions) {
            const {result, error} = await action.run(input);

            // The input for the next action is the output of this action.
            input = result;
            if (error) {
                finalError = error;
                break;
            } else {
                finalResult = result;
            }
        }
        return { finalResult, finalError };
    }
}