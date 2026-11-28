import fs from "fs"
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Builds the specified chat client.
 * @param {string} clientName Full path to client JS file.
 * @param [params] Config parameters.
 * @returns {Promise<*>} Client class.
 */
export async function buildClient(clientName, params = {}) {
    try {
        const modulePath = path.resolve(clientName);
        const moduleUrl = pathToFileURL(modulePath).href;

        const { default: ClientClass } = await import(moduleUrl);
        return new ClientClass(params);
    } catch (error) {
        console.error(error);
    }
}

/**
 * Builds all chat clients as specified in ./config/clients.json .
 * @returns {Promise<*[]>}
 */
export async function buildAllClients() {
    const clients = [];
    try {
        const file = fs.readFileSync(
            `./config/clients.json`,
            "utf8"
        )
        const json = JSON.parse(file);

        for (const clientConfig of json) {
            if (clientConfig.enabled && clientConfig.enabled === true) {
                const instance = await buildClient(clientConfig.path);

                clients.push({
                    name: clientConfig.name,
                    instance
                });
            }
        }

    } catch (error) {
        console.error(error);
    }
    return clients;
}