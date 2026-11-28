import AbstractAction from "./abstractAction.js";
import {readWebpage} from "../llm-utils/read-webpage-util.js";

/**
 * Action to read a webpage.
 */
export default class ReadWebpageAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.addArgsMapping('url', '_');
    }

    /**
     * Reads a webpage.
     * @param {{}} args {filename}
     * @returns {Promise<?>} Content of the webpage..
     */
    async handler(args){
        let content = '';
        const url = args.url;

        try {
            content = await readWebpage(url);
        } catch (error) {
            throw "ReadWebpageAction: Unable to read Webpage: " + url;
        }

        return content;
    }
}