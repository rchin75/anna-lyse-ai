# Anna-Lyse AI #

Personal assistant.

## NOTE ##
Anna-Lyse is an experimental proof of concept, published for educational and portfolio purposes, without any commitment to ongoing development or support.

This project is provided “as is,” without warranty of any kind. Use it at your own risk. It has not been security-hardened or audited, and no guarantee is made that it is secure or suitable for any particular purpose. Review and test it before using it, especially in production or security-sensitive environments.

The project is licensed under the MIT License; see [`LICENSE`](LICENSE) for its full terms.

## Setup ##
The browse skills requires Playright to be installed.

```
npx playwright install

# If later on you want to uninstall Playright:
npm uninstall playwright playwright-core
rm -rf ~/.cache/ms-playwright
npm cache clean --force

# Or to only delete unused browsers:
npx playwright uninstall --unused
```
Text to speech requires Piper, ffmpeg and a player to be installed.

On a Mac:
```
brew install pipx
pipx ensurepath

# Install piper:
pipx install piper-tts

# Fix missing dependency:
pipx inject piper-tts pathvalidate

# Install the voice to use (in a folder of your choice):
wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-amy-medium.onnx
wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-amy-medium.onnx.json

# run Piper:
piper --help

# install ffmpeg
brew install ffmpeg

# also make sure afplay is installed:
afplay test.wav
```

On Linux:
```
# After downloading Piper extract it in a folder of your choice:
tar -xvf piper_linux_x86_64.tar.gz

# Install the voice to use:
wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-amy-medium.onnx
wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-amy-medium.onnx.json


echo "Hello world" | ./piper --model en_US-lessac-medium.onnx --output_file test.wav

# make sure ffmpeg is installed as well.

# Also make sure ffplay is installed:
ffplay test.wav
```


## Running ##
```
node index.js
```

## Environment Variables ##
Specify a .env file:

```
OLLAMA_MODEL=qwen3:1.7b
OLLAMA_MODEL_FINAL_RESULT=gemma3:4b
OLLAMA_MODEL_EMBEDDING=nomic-embed-text:latest
OLLAMA_MODEL_FACTS=gemma3:4b
OLLAMA_MODEL_MEMORY=gemma3:4b
OLLAMA_MODEL_CHAT=gemma3:4b

OLLAMA_URL=http://localhost:11434

# Memory:
MEMORY_DB_PATH=./memory.db

# XMPP Server:
XMPP_AGENT_USER=USER@DOMAIN
XMPP_SERVICE=xmpp://HOSTNAME:5222
XMPP_DOMAIN=DOMAIN
XMPP_USERNAME=anna-lyse
XMPP_PASSWORD=password123

# IDEA Skill:
IDEAS_FOLDER=./test-data

# Shared files folder:
SHARED_FOLDER=./test-data

# Text to Speech
PIPER_PATH=[PIPER_FOLDER]/piper
PIPER_MODEL=[VOICES_FOLDER]/en_US-amy-medium.onnx
AUDIO_PLAYER=ffplay
AUDIO_OUTPUT_FOLDER=./test-data

```
