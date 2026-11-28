import { Agent } from "./agent/agent.js";
import { TaskRunner } from "./runner/taskRunner.js";
import { CRONRunner} from "./runner/cronRunner.js";
import { buildTUI } from "./tui/buildTUI.js";
import { buildAllClients } from "./clients/clientBuilder.js";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const TUI = buildTUI();

// Create all chat clients as specified in config/clients.json
const chatClients = await buildAllClients();
for (const chatClient of chatClients) {
    chatClient.instance.setLoggerFunction(text => {
        logMessage(text);
    });
    chatClient.instance.setReceiveCallback((text) => {
        TUI.userMessage(text);
        taskRunner.addTask({
            type: "chat",
            message: text
        })
    });
    chatClient.instance.start();
}

// Our agent.
const agent = new Agent("Anna-Lyse");

// Task runner.
const taskRunner = new TaskRunner(agent, {
    callback: (response) => {
        if (response.role === "agent") {
            TUI.agentMessage(`${response.response}`);
            TUI.setStatus("Status: idle");
            TUI.render();
            TUI.prompt();
        } else {
            TUI.toolMessage(`${response.response}`);
            TUI.setStatus("Status: idle");
            TUI.render();
        }

        for (const chatClient of chatClients) {
            chatClient.instance.send(`${response.response}`, response.attachment);
        }
    },
    setStatus: (text) => {
        TUI.setStatus(text);
        TUI.render();
    }
});

// Cron Runner.
const cronRunner = new CRONRunner(taskRunner);

/**
 * Logs a message. Use instead of console.log().
 * @param {string} text A log message.
 */
export function logMessage(text) {
    TUI.logMessage(text);
}

// STARTUP
(async  () => {
    TUI.setTaskRunner(taskRunner);
    TUI.setStatus("Status: Initializing ...");
    TUI.render();

    // START
    taskRunner.run();
    await cronRunner.load();
    cronRunner.run();

    // Initialize the agent;
    await agent.initialize({cronJobs : cronRunner.getCronJobs()});

    TUI.prompt();
    TUI.setStatus("Status: idle");
    TUI.render();
})();




