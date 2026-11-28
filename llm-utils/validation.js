/**
 * Validates if a filename is valid.
 * @param {string} name Filename.
 * @returns {boolean} True if valid.
 */
export function isValidFilename(name) {
    if (typeof name !== "string") return false;

    // length check
    if (name.length === 0 || name.length > 255) return false;

    // allow only safe characters
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) return false;

    // forbid traversal
    if (name.includes("..")) return false;

    // forbid path separators
    if (name.includes("/") || name.includes("\\")) return false;

    // forbid shell expansion
    if (name.includes("~") || name.includes("$")) return false;

    // Windows reserved filenames
    const base = name.split(".")[0].toUpperCase();
    const reserved = [
        "CON","PRN","AUX","NUL",
        "COM1","COM2","COM3","COM4","COM5","COM6","COM7","COM8","COM9",
        "LPT1","LPT2","LPT3","LPT4","LPT5","LPT6","LPT7","LPT8","LPT9"
    ];

    if (reserved.includes(base)) return false;

    return true;
}

/**
 * Validates the filename extension.
 * @param {string} filename Filename.
 * @param {Array<string>} allowedExtensions Array of allowed extensions.
 * @returns {*|boolean} True if valid.
 */
export function validateFilenameExtension(filename, allowedExtensions) {
    if (typeof filename !== "string") return false;

    const parts = filename.split(".");
    if (parts.length < 2) return false; // no extension

    const ext = parts.pop().toLowerCase();
    return allowedExtensions.map(e => e.toLowerCase()).includes(ext);
}