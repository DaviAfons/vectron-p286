
class VecFileManager {

    constructor(manager, dos) {

        this.manager = manager;
        this.dos = dos;

        this.drive = dos.drive;
        this.directory = dos.directory;
        this.fs = dos.fs;

        this.selected = 0;
        this.entries = [];

        this.message = "Ready.";

        this.refresh();

    }

    refresh() {

        try {

            this.entries = this.fs.list(
                "",
                this.directory
            );

            this.entries.sort((a, b) => {

                if (a[1].type !== b[1].type) {

                    return a[1].type === "directory"
                        ? -1
                        : 1;

                }

                return a[0].localeCompare(b[0]);

            });

            if (this.directory !== "\\") {

                this.entries.unshift([
                    "..",
                    { type: "directory" }
                ]);

            }

            this.selected = Math.max(
                0,
                Math.min(
                    this.selected,
                    this.entries.length - 1
                )
            );

        } catch (error) {

            this.entries = [];
            this.message = error.message;

        }

    }

    render() {

        const lines = [

            "VEC-FILE MANAGER Version 1.0",
            "========================================",
            "Path: " + this.drive + this.directory,
            "----------------------------------------",
            "NAME                  SIZE",
            "----------------------------------------"

        ];

        if (this.entries.length === 0) {

            lines.push("Directory empty.");

        }

        const start = Math.max(0, this.selected - 9);

        this.entries.slice(start, start + 10)
            .forEach(([name, node], index) => {

                const prefix =
                    start + index === this.selected
                        ? "> "
                        : "  ";

                const size = node.type === "directory"
                    ? "<DIR>"
                    : this.fs.fileSize(node) + " B";

                lines.push(
                    prefix +
                    name.padEnd(20) +
                    size
                );

            });

        lines.push(
            "",
            "----------------------------------------",
            this.message,
            "",
            "ENTER OPEN   F2 RENAME   F3 MKDIR",
            "F4 DRIVE     F5 COPY     F8 DELETE",
            "F9 REFRESH   ESC EXIT"
        );

        return lines.join("\n");

    }

    activity() {

        if (this.drive === "A:") {

            this.dos.hardware.floppyActivity();

        } else {

            this.dos.hardware.diskActivity();

        }

    }

    openSelected() {

        const entry = this.entries[this.selected];

        if (!entry) {
            return;
        }

        const [name, node] = entry;

        if (node.type === "directory") {

            this.directory = this.fs.changeDirectory(
                name,
                this.directory
            );

            this.selected = 0;
            this.refresh();

        } else {

            const path = this.drive +
                this.directory +
                (this.directory === "\\" ? "" : "\\") +
                name;

            this.manager.open("EDIT", path, true);

        }

    }

    renameSelected() {

        const entry = this.entries[this.selected];

        if (!entry || entry[0] === "..") {
            return;
        }

        const name = prompt(
            "New file name:",
            entry[0]
        );

        if (!name) {
            return;
        }

        this.fs.rename(
            entry[0],
            name,
            this.directory
        );

        this.message = "Name updated.";
        this.refresh();

    }

    createDirectory() {

        const name = prompt("Directory name:");

        if (!name) {
            return;
        }

        this.fs.mkdir(
            name,
            this.directory
        );

        this.message = "Directory created.";
        this.refresh();

    }

    switchDrive() {

        if (this.drive === "C:") {

            this.dos.floppy.checkInserted();

            this.drive = "A:";
            this.fs = this.dos.floppy;

        } else {

            this.drive = "C:";
            this.fs = this.dos.hdd;

        }

        this.directory = "\\";
        this.selected = 0;

        this.message = "Drive changed.";

        this.refresh();

    }

    copySelected() {

        const entry = this.entries[this.selected];

        if (!entry || entry[1].type !== "file") {

            throw new Error("Select a file.");

        }

        const destination = prompt(

            "Destination path:",

            (this.drive === "C:" ? "A:" : "C:") +
                "\\" +
                entry[0]

        );

        if (!destination) {
            return;
        }

        const source = this.drive +
            this.directory +
            (this.directory === "\\" ? "" : "\\") +
            entry[0];

        const oldDrive = this.dos.drive;
        const oldDirectory = this.dos.directory;
        const oldFS = this.dos.fs;

        try {

            this.dos.drive = this.drive;
            this.dos.directory = this.directory;
            this.dos.fs = this.fs;

            this.dos.copyFile(source, destination);

            this.message = "1 file copied.";

        } finally {

            this.dos.drive = oldDrive;
            this.dos.directory = oldDirectory;
            this.dos.fs = oldFS;

        }

        this.refresh();

    }

    deleteSelected() {

        const entry = this.entries[this.selected];

        if (!entry || entry[0] === "..") {
            return;
        }

        if (!confirm("Delete " + entry[0] + "?")) {
            return;
        }

        if (entry[1].type === "directory") {

            this.fs.rmdir(
                entry[0],
                this.directory
            );

        } else {

            this.fs.remove(
                entry[0],
                this.directory
            );

        }

        this.message = "Item deleted.";
        this.refresh();

    }

    handleKey(key) {

        try {

            switch (key) {

                case "↑":

                    this.selected = Math.max(
                        0,
                        this.selected - 1
                    );

                    break;

                case "↓":

                    this.selected = Math.max(
                        0,
                        Math.min(
                            this.entries.length - 1,
                            this.selected + 1
                        )
                    );

                    break;

                case "ENTER":

                    this.openSelected();
                    break;

                case "F2":

                    this.renameSelected();
                    break;

                case "F3":

                    this.createDirectory();
                    break;

                case "F4":

                    this.switchDrive();
                    break;

                case "F5":

                    this.copySelected();
                    break;

                case "F8":

                    this.deleteSelected();
                    break;

                case "F9":

                    this.refresh();
                    this.message = "Directory refreshed.";
                    break;

                case "ESC":

                    this.manager.close();
                    return;

            }

            this.activity();

        } catch (error) {

            this.message = error.message;

        }

    }

}
