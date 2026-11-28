/**
 * Task runner.
 */
export class TaskRunner {

    static IDLE = "idle";
    static BUSY = "busy";

    /**
     * Constructor.
     * @param agent The agent.
     * @param options Options.
     */
    constructor(agent, options = {}) {
        this.agent = agent;
        this.options = options;
        this.taskQueue = [];

        this.status = TaskRunner.IDLE;
    }

    /**
     * Adds a task to the task queue.
     * @param task The task to add.
     */
    addTask(task) {
        this.taskQueue.push(task);
    }

    /**
     * Runs the tasks.
     */
    run() {
        // This is the main loop handling requests on the task queue.
        // The task queue will allow us to take inputs from multiple sources and handle them one by one.
        // For example from the chat, but also CRON jobs.
        setInterval(()=> {
            const task = this.taskQueue.pop();
            if ((this.status === TaskRunner.IDLE) && (task && task.message)) {

                this.status = TaskRunner.BUSY;
                if (this.options.setStatus) {
                    this.options.setStatus("Thinking ...");
                }

                this.agent.ask(task.message).then(jsonResponse => {
                    const response = jsonResponse.response;
                    const attachment = jsonResponse.attachment;

                    if (this.options.callback) {
                        this.options.callback({
                            role:  task.type !== 'cronjob' ? 'agent' : 'tool',
                            response,
                            attachment
                        })
                    }

                    this.status = TaskRunner.IDLE;
                }).catch(error => {
                    // Should never happen but just in case.
                    this.status = TaskRunner.IDLE;
                    console.log(error);
                });
            }
        }, 300);
    }
}