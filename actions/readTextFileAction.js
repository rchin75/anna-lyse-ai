import AbstractAction from "./abstractAction.js";
import { isValidFilename, validateFilenameExtension } from "../llm-utils/validation.js";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const SHARED_FOLDER = process.env.SHARED_FOLDER ? process.env.SHARED_FOLDER : "./test-data";

/**
 * Action to read a text file.
 */
export default class ReadTextFileAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.addArgsMapping('filename', '_');
        this.subFolder = "";
    }

    /**
     * Set a subfolder to read from.
     * @param {string} subFolder Subfolder.
     */
    setSubFolfder(subFolder) {
        this.subFolder = subFolder;
    }

    /**
     * Reads a file.
     * @param {{}} args {filename}
     * @returns {Promise<?>} Content.
     */
    async handler(args){
        let content = '';
        const filename = args.filename;

        if ((!isValidFilename(filename)) || (!validateFilenameExtension(filename, ['txt','md','csv','json']))) {
            throw "ReadTextFileAction: Invalid file name.";
        }

        const fullPath = path.resolve(SHARED_FOLDER, this.subFolder, filename);
        if (fs.existsSync(fullPath)) {
            content = fs.readFileSync(fullPath, "utf8");
        } else {
            throw "ReadTextFileAction: File not found.";
        }

        return content;
    }
}