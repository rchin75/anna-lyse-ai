/**
 * Parses an argument string.
 * @param {string} input Input string. For example: location=Amsterdam, street="Streetname 123"
 * @returns {{}} Parsed string.
 */
export function parseArgumentsString(input) {
    const result = {};
    let i = 0;

    const skipWhitespace = () => {
        while (i < input.length && /\s/.test(input[i])) i++;
    };

    const parseKey = () => {
        let start = i;
        while (i < input.length && input[i] !== ":" && input[i] !== "=") i++;
        const key = input.slice(start, i).trim();
        i++; // skip :
        return key;
    };

    const parseQuotedValue = () => {
        const quote = input[i++];
        let value = "";
        let escaped = false;

        while (i < input.length) {
            const char = input[i++];

            if (escaped) {
                value += char;
                escaped = false;
            } else if (char === "\\") {
                escaped = true;
            } else if (char === quote) {
                break;
            } else {
                value += char;
            }
        }

        return value;
    };

    const parseUnquotedValue = () => {
        let start = i;
        while (i < input.length && input[i] !== ",") i++;
        return input.slice(start, i).trim();
    };

    const castValue = (value) => {
        if (value === "true") return true;
        if (value === "false") return false;
        if (value === "null") return null;

        if (!isNaN(value) && value !== "") {
            return Number(value);
        }

        return value;
    };

    while (i < input.length) {
        skipWhitespace();

        const key = parseKey();
        skipWhitespace();

        let value;
        if (input[i] === '"' || input[i] === "'") {
            value = parseQuotedValue();
        } else {
            value = parseUnquotedValue();
        }

        result[key] = castValue(value);

        skipWhitespace();
        if (input[i] === ",") i++; // skip comma
    }

    return result;
}