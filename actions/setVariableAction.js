import AbstractAction from "./abstractAction.js";

/**
 * Action to set a variable.
 */
export default class SetVariableAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.variableName = "X";
    }

    /**
     * Sets the variable name.
     * @param name Name of the variable.
     */
    setVariableName(name) {
        this.variableName = name;
    }

    /**
     * Sets a variable.
     * @param {{}} args {name: value}
     * @returns {Promise<?>} True if successful.
     */
    async handler(args){
        const variableValue = args.value;

        if (this.variableName && this.variableName.length > 0) {
            this.actionsRunner.variables.set(this.variableName, variableValue);
        } else {
            throw "Variable name must be a string";
        }

        return true;
    }

}