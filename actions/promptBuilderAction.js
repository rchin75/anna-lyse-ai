import AbstractAction from "./abstractAction.js";

export default class PromptBuilderAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.template = "";
    }

    /**
     * Sets the template.
     * @param {string} template Template.
     */
    setTemplate(template){
        this.template = template;
    }

    /**
     * Writes a file.
     * @param {{}} args {filename, contents}
     * @returns {Promise<?>} Returns the file name.
     */
    async handler(args){
        const content = args.content;
        const filename = args.filename;

        let prompt = this._interpolate(this.template, args);

        return prompt;

    }

    /**
     * Interpolates a template. It replaces {{ variable }} by the value of params.variable.
     * @param {string} template The template.
     * @param {{}}params Parameters object.
     * @returns {*}
     * @private
     */
    _interpolate(template, params) {
        return template.replace(/\{\{([^}]+)\}\}/g, (_, path) => {
            const value = path.trim().split('.').reduce((obj, key) => obj?.[key], params);
            return value ?? `{{${path}}}`;
        });
    }
}