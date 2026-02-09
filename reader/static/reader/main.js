import { splitWordAtORP } from './orp.js';

class SpeedReader {
    constructor() {
        // DOM Elements
        this.app = document.getElementById('app');
        this.readerContainer = document.getElementById('reader-container');
        this.controlsContainer = document.getElementById('controls-container');
        this.inputArea = document.getElementById('input-area');
        this.playbackControls = document.getElementById('playback-controls');

        this.textInput = document.getElementById('text-input');
        this.startBtn = document.getElementById('start-btn');
        this.playPauseBtn = document.getElementById('play-pause-btn');
        this.stopBtn = document.getElementById('stop-btn');
        this.wpmSlider = document.getElementById('wpm-slider');
        this.wpmDisplay = document.getElementById('wpm-display');

        this.wordPrefix = document.getElementById('word-prefix');
        this.wordOrp = document.getElementById('word-orp');
        this.wordSuffix = document.getElementById('word-suffix');

        this.iconPlay = document.getElementById('icon-play');
        this.iconPause = document.getElementById('icon-pause');

        // Split Screen Elements
        this.bottomPane = document.getElementById('bottom-pane');
        this.paragraphContent = document.getElementById('paragraph-content');

        this.uploadForm = document.getElementById('upload-form');
        this.pdfUpload = document.getElementById('pdf-upload');

        // State
        this.words = [];
        this.currentIndex = 0;
        this.isPlaying = false;
        this.wpm = 450;
        this.timer = null;

        // Bindings
        this.init();
    }

    init() {
        this.startBtn.addEventListener('click', () => this.startReading());
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.stopBtn.addEventListener('click', () => this.stopReading());
        this.wpmSlider.addEventListener('input', (e) => this.updateWPM(e.target.value));
        this.pdfUpload.addEventListener('change', () => this.handleFileUpload());

        document.getElementById('rewind-btn').addEventListener('click', () => this.rewind());
        document.getElementById('forward-btn').addEventListener('click', () => this.forward());

        // Paragraph Click Navigation
        this.paragraphContent.addEventListener('click', (e) => {
            if (e.target.classList.contains('word-span')) {
                const index = parseInt(e.target.dataset.index, 10);
                this.jumpToSentence(index);
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                if (!this.readerContainer.classList.contains('hidden')) {
                    e.preventDefault(); // Prevent scrolling
                    this.togglePlayPause();
                }
            }
        });
    }

    handleFileUpload() {
        const file = this.pdfUpload.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('pdf_file', file);

        this.startBtn.disabled = true;
        this.startBtn.textContent = 'Loading...';

        const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;

        fetch('/upload/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': csrfToken,
            },
            body: formData,
        })
        .then(response => response.json())
        .then(data => {
            if (data.text) {
                this.textInput.value = data.text;
            } else if (data.error) {
                alert(`Error: ${data.error}`);
            }
        })
        .catch(error => {
            console.error('Error uploading file:', error);
            alert('An error occurred while uploading the file.');
        })
        .finally(() => {
            this.startBtn.disabled = false;
            this.startBtn.textContent = 'Start Reading';
            this.uploadForm.reset();
        });
    }

    startReading() {
        const text = this.textInput.value.trim();
        if (!text) return;


        // Split text into words
        // Parse Markdown to HTML, then extract text content
        const html = marked.parse(text);
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        const cleanText = tempDiv.textContent || tempDiv.innerText || '';

        this.words = cleanText.split(/\s+/).filter(word => word.length > 0);

        if (this.words.length === 0) return;

        this.currentIndex = 0;
        this.isPlaying = true;

        // Render Paragraph View
        this.renderParagraph();

        // UI Transition
        this.inputArea.classList.add('hidden');
        this.readerContainer.classList.remove('hidden');
        this.playbackControls.classList.remove('hidden');
        this.bottomPane.classList.remove('hidden');
        this.updatePlayPauseIcon();

        this.scheduleNextWord();
    }

    renderParagraph() {
        this.paragraphContent.innerHTML = this.words.map((word, index) =>
            `<span class="word-span" data-index="${index}">${word} </span>`
        ).join('');
    }

    stopReading() {
        this.pause();
        this.currentIndex = 0;
        this.readerContainer.classList.add('hidden');
        this.playbackControls.classList.add('hidden');
        this.bottomPane.classList.add('hidden');
        this.inputArea.classList.remove('hidden');
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.currentIndex >= this.words.length) {
            this.currentIndex = 0;
        }
        this.isPlaying = true;
        this.updatePlayPauseIcon();
        this.scheduleNextWord();
    }

    pause() {
        this.isPlaying = false;
        this.updatePlayPauseIcon();
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }



    updateWPM(newWpm) {
        this.wpm = parseInt(newWpm, 10);
        this.wpmDisplay.textContent = `${this.wpm} wpm`;
    }

    updatePlayPauseIcon() {
        if (this.isPlaying) {
            this.iconPlay.classList.add('hidden');
            this.iconPause.classList.remove('hidden');
        } else {
            this.iconPlay.classList.remove('hidden');
            this.iconPause.classList.add('hidden');
        }
    }

    scheduleNextWord() {
        if (!this.isPlaying) return;

        if (this.currentIndex >= this.words.length) {
            this.pause();
            return;
        }

        const word = this.words[this.currentIndex];
        this.renderWord(word);
        this.highlightWord(this.currentIndex);
        this.currentIndex++;

        // Calculate delay
        // Base delay from WPM: 60000 ms / WPM
        let delay = 60000 / this.wpm;

        // Optional: Add slight pause for punctuation (simple heuristic)
        const lastChar = word.slice(-1);
        if (['.', '!', '?', ';'].includes(lastChar)) {
            delay *= 2.5; // 2x pause for sentences (e.g. 266ms at 450wpm)
        } else if ([',', ':'].includes(lastChar)) {
            delay *= 2.0; // 1.5x pause for clauses (e.g. 200ms at 450wpm)
        }

        this.timer = setTimeout(() => {
            this.scheduleNextWord();
        }, delay);
    }

    renderWord(word) {
        const { prefix, orp, suffix } = splitWordAtORP(word);
        this.wordPrefix.textContent = prefix;
        this.wordOrp.textContent = orp;
        this.wordSuffix.textContent = suffix;
    }

    highlightWord(index) {
        // Remove previous highlight
        const prevWords = this.paragraphContent.querySelectorAll('.active-word');
        prevWords.forEach(el => el.classList.remove('active-word'));

        // Find sentence boundaries
        let start = index;
        while (start > 0) {
            const prevWord = this.words[start - 1];
            if (['.', '!', '?'].includes(prevWord.slice(-1))) {
                break;
            }
            start--;
        }

        let end = index;
        while (end < this.words.length - 1) {
            const currWord = this.words[end];
            if (['.', '!', '?'].includes(currWord.slice(-1))) {
                break;
            }
            end++;
        }

        // Highlight all words in the sentence
        for (let i = start; i <= end; i++) {
            const el = this.paragraphContent.querySelector(`.word-span[data-index="${i}"]`);
            if (el) el.classList.add('active-word');
        }

        // Auto-scroll to the current word (keep focus)
        const current = this.paragraphContent.querySelector(`.word-span[data-index="${index}"]`);
        if (current) {
            current.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
                inline: 'nearest'
            });
        }
    }

    jumpToSentence(index) {
        // Find start of sentence (backward search)
        let startIndex = index;
        while (startIndex > 0) {
            const prevWord = this.words[startIndex - 1];
            if (['.', '!', '?'].includes(prevWord.slice(-1))) {
                break;
            }
            startIndex--;
        }

        this.currentIndex = startIndex;

        // Update UI immediately
        if (this.isPlaying) {
            if (this.timer) clearTimeout(this.timer);
            this.scheduleNextWord();
        } else {
            const word = this.words[this.currentIndex];
            this.renderWord(word);
            this.highlightWord(this.currentIndex);
        }
    }

    rewind() {
        this.jump(-5);
    }

    forward() {
        this.jump(5);
    }

    jump(offset) {
        if (this.words.length === 0) return;

        let newIndex = this.currentIndex + offset;

        // Clamp index
        if (newIndex < 0) newIndex = 0;
        if (newIndex >= this.words.length) newIndex = this.words.length - 1;

        this.currentIndex = newIndex;

        if (this.isPlaying) {
            // If playing, reset timer to apply jump immediately
            if (this.timer) clearTimeout(this.timer);
            this.scheduleNextWord();
        } else {
            // If paused, just render the new word
            const word = this.words[this.currentIndex];
            this.renderWord(word);
            this.highlightWord(this.currentIndex);
        }
    }
}

// Initialize
new SpeedReader();
