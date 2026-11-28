process.env.NODE_NO_WARNINGS = "1"
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"

import { client , xml } from "@xmpp/client";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config({quiet: true});

/**
 * XMPP Client.
 */
export default class XMPPClient {
    /**
     * Constructor.
     * @param [params] Config params.
     */
    constructor(params = {}) {
        this.user = params.user ? params.user : process.env.XMPP_AGENT_USER;

        // Receive should be an async function with argument text
        this.receive = null;
        this.logMessage = (text) => console.log(text);

        this.xmpp = client({
            service: params.service ? params.service : process.env.XMPP_SERVICE,
            domain: params.domain ? params.domain : process.env.XMPP_DOMAIN,
            username: params.username ? params.username : process.env.XMPP_USERNAME,
            password: params.password ? params.password : process.env.XMPP_PASSWORD,
            //socketOptions: {
            //    rejectUnauthorized: false
            //}
        });

        this.xmpp.on("error", err => {
            this.logMessage("XMPP error: " + err.toString());
            //console.error("XMPP Error: " , err);
        });

        this.xmpp.on("online", async address => {
            this.logMessage("XMPP online as " + address.toString());
            //console.log("XMPP Online: " + address.toString());

            // announce availability
            await this.xmpp.send(xml("presence"));
        });

        this.xmpp.on("stanza", async stanza => {
            //console.log("XMPP Stanza: " , stanza);
            if (stanza.is("message") && stanza.getChildText("body")) {

                const from = stanza.attrs.from
                const text = stanza.getChildText("body")

                //console.log("Message from", from, text)

                if ((from.startsWith(this.user + "/")) && (this.receive)) {
                    await this.receive(text);
                } else {
                    // Echo the received message.
                    const reply = xml(
                        "message",
                        { type: "chat", to: from },
                        xml("body", {}, "Hello! I received: " + text)
                    )

                    await this.xmpp.send(reply)
                }

            }
        });

    }

    /**
     * Sets the logger.
     * @param logger Logger function.
     */
    setLoggerFunction(logger) {
        this.logMessage = logger;
    }

    /**
     * Sets the callback function
     * @param receiveCallback Function to call when a message is received from the user.
     */
    setReceiveCallback(receiveCallback) {
        this.receive = receiveCallback;
    }

    /**
     * Sends a message to the user.
     * @param {string} message The message.
     * @param {string} attachment The location of a file to attach.
     * @returns {Promise<void>}
     */
    async send(message, attachment) {
        let reply;
        if (attachment && attachment.trim().length > 0 && fs.existsSync(attachment)) {
            const url = await this._uploadAndSendAudio(attachment);
        } else {
            // Normal reply
            reply = xml(
                "message",
                { type: "chat", to: this.user },
                xml("body", {}, message)
            );
            await this.xmpp.send(reply)
        }
    }

    /**
     * Starts the XMPP client.
     */
    start() {
        this.xmpp.start();
    }

    /**
     * Uploads and sends an audio file (attachment).
     * @param {string} filePath Path to audio file.
     * @returns {Promise<*>} URL.
     * @private
     */
    async _uploadAndSendAudio(filePath) {
        const stat = await fs.promises.stat(filePath);
        const fileName = path.basename(filePath);
        const fileSize = stat.size;

        const contentType = "audio/ogg"; // important for Conversations

        // 1. Request upload slot
        const iq = xml(
            "iq",
            {
                type: "get",
                to: `upload.${this.xmpp.options.domain}`, // e.g. upload.example.com
                id: "upload1"
            },
            xml("request", {
                xmlns: "urn:xmpp:http:upload:0",
                filename: fileName,
                size: fileSize,
                "content-type": contentType
            })
        );

        const response = await this.xmpp.sendReceive(iq);

        // 2. Extract PUT and GET URLs
        const slot = response.getChild("slot", "urn:xmpp:http:upload:0");

        if (!slot) {
            throw new Error("No upload slot returned");
        }

        const put = slot.getChild("put");
        const get = slot.getChild("get");

        const putUrl = put.attrs.url;
        const getUrl = get.attrs.url;

        if (!putUrl || !getUrl) {
            throw new Error("Invalid upload slot response");
        }

        // 3. Upload file via HTTP PUT
        const stream = fs.createReadStream(filePath);

        const headers = {
            "Content-Type": contentType,
            "Content-Length": stat.size
        };

        // Extract extra headers from slot
        const putHeaders = put.getChildren("header");
        for (const h of putHeaders) {
            headers[h.attrs.name] = h.text();
        }

        const uploadRes = await fetch(putUrl, {
            method: "PUT",
            headers,
            body: stream,
            duplex: "half"
        });

        if (!uploadRes.ok) {
            throw new Error(`Upload failed: ${uploadRes.status}`);
        }

        // 4. Send message with URL (OOB format)
        const message = xml(
            "message",
            { type: "chat", to: this.user },
            xml("body", {}, getUrl),
            xml("x", { xmlns: "jabber:x:oob" },
                xml("url", {}, getUrl)
            )
        );

        await this.xmpp.send(message);

        return getUrl; // useful for logging/debugging
    }
}
