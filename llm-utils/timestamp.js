/**
 * Gets a local timestamp.
 * @returns {string} Timestamp.
 */
export function getLocalTimestamp() {
    const d = new Date();

    const pad = n => String(n).padStart(2, "0");

    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}