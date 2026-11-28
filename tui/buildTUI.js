import blessed from "blessed";

export function buildTUI() {

    let taskRunner = null;
    function setTaskRunner(runner) {
        taskRunner = runner;
    }

    // Setup the UI.
    const screen = blessed.screen({
        smartCSR: true,
        title: "Anna-Lyse",
        mouse: true
    });

    // Chat window
    const chatBox = blessed.log({
        top: 0,
        left: 0,
        width: "100%",
        //height: "85%",
        bottom: 4,
        border: "line",
        label: " Anna-Lyse Chat",
        scrollable: true,
        alwaysScroll: true,
        scrollback: 1000,
        mouse: true,
        keys: true,
        vi: true,
        tags: true,
        scrollbar: {
            ch: " ", inverse: true,
            track: { bg: "gray" },
            style: { bg: "white" }
        }
    });

    // Status line
    const status = blessed.box({
        bottom: 3,
        height: 1,
        width: "100%",
        content: "Status: idle",
        style: { fg: "yellow" }
    });

    // Input box
    const input = blessed.textbox({
        bottom: 0,
        height: 3,
        width: "100%",
        border: "line",
        inputOnFocus: true
    });

    // Key bindings to allow scrolling the chat box.
    input.key(["pageup"], () => {
        chatBox.scroll(-10);
        screen.render();
    });

    input.key(["pagedown"], () => {
        chatBox.scroll(10);
        screen.render();
    });

    input.key(["up"], () => {
        chatBox.scroll(-1);
        screen.render();
    });

    input.key(["down"], () => {
        chatBox.scroll(1);
        screen.render();
    });

    input.key(["end"], () => {
        chatBox.setScrollPerc(100);
        screen.render();
    });

    screen.append(chatBox);
    screen.append(status);
    screen.append(input);

    function prompt() {
        input.clearValue();
        input.focus();
        input.readInput();
    }

    function userMessage(text) {
        chatBox.log(`\n{green-fg}You:{/} ${text}`);
    }

    function agentMessage(text) {
        chatBox.log(`{cyan-fg}Anna-Lyse:{/} ${text}`);
    }

    function toolMessage(text) {
        chatBox.log(`{yellow-fg}Anna-Lyse:{/} ${text}`);
    }

    function logMessage(text) {
        chatBox.log(`{magenta-fg}Log: ${text}{/}`);
    }

    function setStatus(text) {
        status.setContent(text);
    }

    function render() {
        screen.render();
    }

    // Handle enter key
    input.on("submit", (text) => {

        if (text.trim() === '') {
            prompt();
            return;
        }

        userMessage(`${text}`);
        setStatus("Status: thinking...");

        // Push the message to the task queue, which will pass them one by one to the agent.
        taskRunner.addTask({
            type: "chat",
            message: text
        });

        input.clearValue();
        screen.render();
    });

    // exit
    screen.key(["escape", "q", "C-c"], () => process.exit(0));

    screen.render();

    return {
        setStatus,
        agentMessage,
        userMessage,
        toolMessage,
        logMessage,
        prompt,
        render,
        setTaskRunner
    }
}