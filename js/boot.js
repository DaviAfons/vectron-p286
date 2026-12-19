
class BootController {

    constructor(hardware, bios, speaker) {

        this.hardware = hardware;
        this.bios = bios;
        this.speaker = speaker;

        this.timers = [];
        this.active = false;

        this.onRender = null;
        this.onComplete = null;

    }

    schedule(callback, delay) {

        const timer = setTimeout(() => {

            if (this.active) {

                callback();

            }

        }, delay);

        this.timers.push(timer);

    }

    cancel() {

        this.active = false;

        this.timers.forEach(timer => {

            clearTimeout(timer);

        });

        this.timers = [];

    }

    render(text) {

        if (this.onRender) {

            this.onRender(text);

        }

    }

    start() {

        this.cancel();

        this.active = true;

        const specs =
            this.hardware.getSpecifications();

        const config = this.bios.config;

        const header = [

            "VECTRON SYSTEM BIOS v1.04",
            "Copyright (C) 1989 Vectron Corp.",
            "",
            specs.processor + " - " +
                specs.frequency + " MHz",
            ""

        ].join("\n");

        let memory = 0;

        let delay = 0;

        this.render(header + "\nInitializing...");

        if (config.memoryTest) {

            for (
                let value = 64;
                value <= specs.ram;
                value += 64
            ) {

                delay += 100;

                this.schedule(() => {

                    memory = value;

                    this.render(

                        header +
                        "\nMemory Test: " +
                        memory + " KB"

                    );

                }, delay);

            }

        } else {

            memory = specs.ram;
            delay = 300;

        }

        delay += 300;

        this.schedule(() => {

            this.render(

                header +
                "\nMemory: " + memory + " KB OK\n\n" +

                "Hard Disk C: 20 MB ........ OK\n" +
                "Floppy A: 1.44 MB ......... OK\n" +
                "Keyboard Controller ....... OK\n" +
                "System CMOS ............... OK\n\n" +

                "Press F2 to enter SETUP"

            );

            this.speaker.enabled = config.speaker;

            this.speaker.startupBeep();

        }, delay);

        this.schedule(() => {

            this.cancel();

            if (this.onComplete) {

                this.onComplete();

            }

        }, delay + 5000);

    }

}
