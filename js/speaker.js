
class PCSpeaker {

    constructor() {

        this.audioContext = null;
        this.enabled = true;

    }

    async beep(frequency = 1000, duration = 150) {

        if (!this.enabled) {
            return;
        }

        try {

            if (!this.audioContext) {

                const AudioContextClass =
                    window.AudioContext ||
                    window.webkitAudioContext;

                this.audioContext =
                    new AudioContextClass();

            }

            if (this.audioContext.state === "suspended") {

                await this.audioContext.resume();

            }

            const oscillator =
                this.audioContext.createOscillator();

            const gain =
                this.audioContext.createGain();

            oscillator.type = "square";
            oscillator.frequency.value = frequency;

            gain.gain.value = 0.08;

            oscillator.connect(gain);
            gain.connect(this.audioContext.destination);

            oscillator.start();

            oscillator.stop(
                this.audioContext.currentTime +
                duration / 1000
            );

            oscillator.onended = function() {

                oscillator.disconnect();
                gain.disconnect();

            };

        } catch (error) {

            console.error("PC Speaker error:", error);

        }

    }

    startupBeep() {

        this.beep(1000, 200);

    }

    errorBeep() {

        this.beep(400, 350);

    }

    enable() {

        this.enabled = true;

    }

    disable() {

        this.enabled = false;

    }

}
