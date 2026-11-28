import cron from "node-cron";
import fs from "fs"
import { logMessage} from "../index.js";

export class CRONRunner {

    /**
     * Constructor.
     * @param taskRunner The task runner.
     */
    constructor(taskRunner) {
        this.taskRunner = taskRunner;
        this.cronJobs = [];
    }

    /**
     * Loads the cron jobs but does not run them yet.
     */
    async load() {
        try {

            const cronjobsFile = fs.readFileSync(
                `./config/cronjobs.json`,
                "utf8"
            )

            const json = JSON.parse(cronjobsFile);
            if (json.enabled && json.enabled === true) {
                this.cronJobs = json.jobs;
            } else {
                this.cronJobs = [];
                logMessage("CRON jobs disabled.");
            }

        } catch (e) {
            logMessage("Error loading cronjobs.json", e);
        }
    }

    /**
     * Runs the cron jobs.
     */
    run() {

        for (const cronjob of this.cronJobs) {

            if (cronjob.enabled && cronjob.enabled === true) {
                cron.schedule(cronjob.schedule, () => {
                    logMessage(`cronjob ${cronjob.name} scheduled.`);
                    this.taskRunner.addTask({
                        type: "cronjob",
                        message: cronjob.prompt,
                    });
                });
            }

        }

    }

    /**
     * Gets the cron jobs.
     * @returns {[]}
     */
    getCronJobs() {
        return this.cronJobs;
    }
}