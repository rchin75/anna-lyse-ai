import { spawn } from "child_process";
import path from "path";
import dotenv from "dotenv";

dotenv.config({quiet: true});

const PIPER_PATH = process.env.PIPER_PATH;
const MODEL = process.env.PIPER_MODEL;
const PLAYER = process.env.AUDIO_PLAYER;
const OUTPUT_FOLDER = process.env.AUDIO_OUTPUT_FOLDER;

export async function speakOgg(text) {
    const wav = await speak(text);
    const ogg = await convertToOgg(wav);
    return ogg;
}

/**
 * Speaks the provided texts and generates a sound output file.
 * @param {string} text Text.
 * @returns {Promise<*>} Output file path.
 */
export function speak(text) {
    return new Promise((resolve, reject) => {

        if (!PIPER_PATH || !MODEL || !OUTPUT_FOLDER) {
            reject(new Error("Speak: PIPER_PATH, PIPER_MODEL, OUTPUT_FOLDER parameter must be specified"));
        }

        const outputFile = path.resolve(OUTPUT_FOLDER, "output.wav");
        const sanitized = sanitize(text);

        const piper = spawn(PIPER_PATH, [
            "--model", MODEL,
            "--length_scale", "0.9",
            "--output_file", outputFile
        ]);

        piper.stdin.write(sanitized);
        piper.stdin.end();

        // Handle errors
        piper.on("error", (err) => {
            reject(err);
        });

        piper.on("close", (code) => {
            // play audio
            if (PLAYER && PLAYER.trim().length > 0) {
                if (PLAYER === "ffplay") {
                    // ffplay on Linux:
                    spawn(PLAYER, ["-nodisp", "-autoexit", outputFile]);
                } else {
                    // or "afplay" on macOS
                    spawn(PLAYER, [outputFile]);
                }
            }

            // Handle completion.
            if (code === 0) {
                resolve(outputFile); // ✅ return file path
            } else {
                reject(new Error(`Speak: Piper exited with code ${code}`));
            }
        });
    });
}

/**
 * Convers the WAV file to an OGG file.
 * @param inputFile WAV file.
 * @returns {Promise<unknown>} OGG file.
 */
export function convertToOgg(inputFile) {
    return new Promise((resolve, reject) => {
        const outputFile = inputFile.replace(/\.wav$/, ".ogg");

        const ffmpeg = spawn("ffmpeg", [
            "-y",                 // overwrite output if exists
            "-i", inputFile,      // input file
            "-c:a", "libopus",    // codec
            outputFile
        ]);

        let stderr = "";

        ffmpeg.stderr.on("data", (data) => {
            stderr += data.toString();
        });

        ffmpeg.on("error", reject);

        ffmpeg.on("close", (code) => {
            if (code === 0) {
                resolve(outputFile); // ✅ return new file
            } else {
                reject(new Error(stderr || `ffmpeg exited with code ${code}`));
            }
        });
    });
}

function sanitize(markdown) {
    let text = markdown;
    text = text.replace(/^#+\s*/gm, "")      // headers
        .replace(/\*+/g, "")          // bold/italic
        .replace(/`+/g, "")           // code
        .replace(/\[(.*?)\]\(.*?\)/g, "$1"); // links

    // Add pauses for headers
    text = text.replace(/\n{2,}/g, "\n. \n");
    //text = text.replace(/\s+/g, " ");
    text = text.replaceAll("* "," ")
    return text;
}