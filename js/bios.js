
class VectronBIOS {

    constructor() {

        this.version = "1.04";
        this.storageKey = "vectron_bios_config";

        this.defaults = {

            bootOrder: "A:, C:",
            memoryTest: true,
            speaker: true,
            date: "1989-12-19",
            time: "08:00"

        };

        this.config = this.load();

        this.active = false;
        this.selected = 0;
        this.draft = null;

        this.onRender = null;
        this.onExit = null;

    }

    load() {

        try {

            const saved =
                localStorage.getItem(this.storageKey);

            if (saved) {

                return {
                    ...this.defaults,
                    ...JSON.parse(saved)
                };

            }

        } catch (error) {

            console.error("BIOS load error:", error);

        }

        return { ...this.defaults };

    }

    save() {

        try {

            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.config)
            );

        } catch (error) {

            console.error("BIOS save error:", error);

        }

    }

    open() {

        this.active = true;
        this.selected = 0;
        this.draft = { ...this.config };

        this.render();

    }

    render() {

        const options = [

            "System Date       [" +
                this.draft.date + "]",

            "System Time       [" +
                this.draft.time + "]",

            "Boot Sequence     [" +
                this.draft.bootOrder + "]",

            "Memory Test       [" +
                (this.draft.memoryTest
                    ? "Enabled" : "Disabled") + "]",

            "System Speaker    [" +
                (this.draft.speaker
                    ? "Enabled" : "Disabled") + "]",

            "Load Setup Defaults",

            "Save and Exit",

            "Exit Without Saving"

        ];

        let lines = [

            "VECTRON BIOS SETUP UTILITY",
            "Version " + this.version,
            "====================================",
            ""

        ];

        options.forEach((option, index) => {

            const prefix =
                index === this.selected ? "> " : "  ";

            lines.push(prefix + option);

        });

        lines.push("");
        lines.push("------------------------------------");
        lines.push("UP/DOWN : Select");
        lines.push("ENTER   : Change");
        lines.push("F10     : Save and Exit");
        lines.push("ESC     : Exit Without Saving");

        if (this.onRender) {

            this.onRender(lines.join("\n"));

        }

    }

    handleKey(key) {

        if (!this.active) {
            return;
        }

        switch (key) {

            case "↑":

                this.selected =
                    (this.selected + 7) % 8;

                break;

            case "↓":

                this.selected =
                    (this.selected + 1) % 8;

                break;

            case "ENTER":

                this.changeOption();

                break;

            case "F10":

                this.exit(true);

                return;

            case "ESC":

                this.exit(false);

                return;

        }

        if (this.active) {

            this.render();

        }

    }

    changeOption() {

        switch (this.selected) {

            case 0: {

                const date = prompt(
                    "System Date (YYYY-MM-DD)",
                    this.draft.date
                );

                if (
                    date &&
                    /^\d{4}-\d{2}-\d{2}$/.test(date)
                ) {

                    const parsed =
                        new Date(date + "T00:00:00Z");

                    if (
                        !isNaN(parsed.getTime()) &&
                        parsed.toISOString().slice(0, 10)
                            === date
                    ) {

                        this.draft.date = date;

                    }

                }

                break;

            }

            case 1: {

                const time = prompt(
                    "System Time (HH:MM)",
                    this.draft.time
                );

                if (
                    time &&
                    /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
                ) {

                    this.draft.time = time;

                }

                break;

            }

            case 2:

                this.draft.bootOrder =
                    this.draft.bootOrder === "A:, C:"
                        ? "C:, A:"
                        : "A:, C:";

                break;

            case 3:

                this.draft.memoryTest =
                    !this.draft.memoryTest;

                break;

            case 4:

                this.draft.speaker =
                    !this.draft.speaker;

                break;

            case 5:

                this.draft = { ...this.defaults };

                break;

            case 6:

                this.exit(true);

                break;

            case 7:

                this.exit(false);

                break;

        }

    }

    exit(saveChanges) {

        if (saveChanges) {

            this.config = { ...this.draft };
            this.save();

        }

        this.active = false;
        this.draft = null;

        if (this.onExit) {

            this.onExit();

        }

    }

}
