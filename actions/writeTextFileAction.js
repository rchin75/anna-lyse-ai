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
export default class WriteTextFileAction extends AbstractAction {
    /**
     * Constructor.
     * @param {string} name Name of the action.
     */
    constructor(name) {
        super(name);
        this.addArgsMapping('content', '_');
        this.addArgsMapping('filename', 'output.txt');
        this.overwrite = false;
    }

    /**
     * Overwrite already existing file?
     * @param overwrite True to overwrite.
     */
    setOverWrite(overwrite) {
        this.overwrite = overwrite;
        this.subFolder = "";
    }

    /**
     * Sets a subfolder.
     * @param {string} subFolder Subfolder.
     */
    setSubFolder(subFolder) {
        this.subFolder = subFolder;
    }

    /**
     * Writes a file.
     * @param {{}} args {filename, contents}
     * @returns {Promise<?>} Returns the file name.
     */
    async handler(args){
        const content = args.content;
        const filename = args.filename;

        if ((!isValidFilename(filename)) || (!validateFilenameExtension(filename, ['txt','md','csv','json']))) {
            throw "WriteTextFileAction: Invalid file name.";
        }

        const fullPath = path.resolve(SHARED_FOLDER, this.subFolder, filename);
        if ((this.overwrite) || (!fs.existsSync(fullPath))) {
            fs.writeFileSync(fullPath, content);
        } else {
            throw "WriteTextFileAction: File already exists: " + filename;
        }

        return filename;
    }
}