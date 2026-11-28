import ActionsRunner from "./actionsRunner.js";
import SetVariableAction from "./setVariableAction.js";
import AskOllamaAction from "./askOllamaAction.js";
import ReadTextFileAction from "./readTextFileAction.js";
import WriteTextFileAction from "./writeTextFileAction.js";


const runner = new ActionsRunner();

const args = {text: "Hi there"};

const variableAction = new SetVariableAction("SetX");
variableAction.setVariableName("X");
variableAction.addArgsMapping("value", "{text}");

const readTextFileAction = new ReadTextFileAction("ReadFile");
readTextFileAction.addArgsMapping("filename", "test.md");

const writeTextFileAction = new WriteTextFileAction("WriteFile");
writeTextFileAction.addArgsMapping("filename", "output.md");
writeTextFileAction.addArgsMapping("content", "{_}")
writeTextFileAction.setOverWrite(true);

const askAction = new AskOllamaAction("askOllama");
askAction.addArgsMapping("prompt", "{X}");

runner.addAction(variableAction);
runner.addAction(readTextFileAction);
runner.addAction(writeTextFileAction);
runner.addAction(askAction);

(async  () => {
    const result = await runner.run(args)
    console.log(result);
    runner.destroy();
})();

