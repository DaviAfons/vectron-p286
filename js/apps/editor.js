
class VecEditor {

    constructor(manager, dos, filename = "UNTITLED.TXT") {

        this.manager = manager;
        this.dos = dos;

        this.filename = filename.toUpperCase();

        const target = dos.resolveDrive(this.filename);

        this.fs = target.fs;
        this.path = target.path;
        this.directory = target.current;

        this.content = "";
        this.cursor = 0;
        this.dirty = false;
        this.message = "Ready.";

        const { parent, name } = this.fs.getParent(
            this.path,
            this.directory
        );

        if (Object.hasOwn(parent.children, name)) {

            this.content = this.fs.read(
                this.path,
                this.directory
            );

        }

        this.cursor = this.content.length;
    }

    render() {

        const before = this.content.slice(0, this.cursor);
        const after = this.content.slice(this.cursor);

        return [

            "VEC-EDIT Version 1.0",
            "Copyright (C) 1989 Vectron Corp.",
            "========================================",
            "File: " + this.filename +
                (this.dirty ? " *" : ""),
            "----------------------------------------",
            "",
            before + "█" + after,
            "",
            "----------------------------------------",
            this.content.length + " characters",
            this.message,
            "",
            "F2 SAVE   F3 SAVE AS   ESC EXIT"

        ].join("\n");

    }

    insert(text) {

        if (this.content.length + text.length > 32768) {

            this.message = "Editor buffer full.";
            return;

        }

        this.content =
            this.content.slice(0, this.cursor) +
            text +
            this.content.slice(this.cursor);

        this.cursor += text.length;
        this.dirty = true;

    }

    save() {

        try {

            this.fs.write(
                this.path,
                this.content,
                this.directory
            );

            if (this.fs === this.dos.floppy) {

                this.dos.hardware.floppyActivity();

            } else {

                this.dos.hardware.diskActivity();

            }

            this.dirty = false;
            this.message = "File saved successfully.";

        } catch (error) {

            this.message = error.message;

        }

    }

    saveAs() {

        const name = prompt(
            "Save file as:",
            this.filename
        );

        if (!name) {
            return;
        }

        const old = {
            filename: this.filename,
            fs: this.fs,
            path: this.path,
            directory: this.directory
        };

        try {

            const target = this.dos.resolveDrive(name);

            const { parent, name: file } =
                target.fs.getParent(
                    target.path,
                    target.current
                );

            if (
                Object.hasOwn(parent.children, file) &&
                !confirm("Overwrite existing file?")
            ) {
                return;
            }

            this.filename = name.toUpperCase();
            this.fs = target.fs;
            this.path = target.path;
            this.directory = target.current;

            this.save();

            if (this.message !== "File saved successfully.") {

                Object.assign(this, old);

            }

        } catch (error) {

            Object.assign(this, old);
            this.message = error.message;

        }

    }

    moveVertical(direction) {

        const before = this.content.slice(0, this.cursor);

        const start = before.lastIndexOf("\n") + 1;

        const column = this.cursor - start;

        if (direction < 0 && start > 0) {

            const previousEnd = start - 1;

            const previousStart =
                this.content.lastIndexOf(
                    "\n",
                    previousEnd - 1
                ) + 1;

            this.cursor = Math.min(
                previousStart + column,
                previousEnd
            );

        }

        if (direction > 0) {

            const end = this.content.indexOf(
                "\n",
                this.cursor
            );

            if (end !== -1) {

                const nextStart = end + 1;

                let nextEnd = this.content.indexOf(
                    "\n",
                    nextStart
                );

                if (nextEnd === -1) {

                    nextEnd = this.content.length;

                }

                this.cursor = Math.min(
                    nextStart + column,
                    nextEnd
                );

            }

        }

    }

    handleKey(key) {

        switch (key) {

            case "F2":

                this.save();
                break;

            case "F3":

                this.saveAs();
                break;

            case "ESC":

                if (
                    !this.dirty ||
                    confirm("Discard unsaved changes?")
                ) {

                    this.manager.close();

                }

                break;

            case "ENTER":

                this.insert("\n");
                break;

            case "TAB":

                this.insert("    ");
                break;

            case "SPACE":

                this.insert(" ");
                break;

            case "BKSP":

                if (this.cursor > 0) {

                    this.content =
                        this.content.slice(0, this.cursor - 1) +
                        this.content.slice(this.cursor);

                    this.cursor--;
                    this.dirty = true;

                }

                break;

            case "DEL":

                if (this.cursor < this.content.length) {

                    this.content =
                        this.content.slice(0, this.cursor) +
                        this.content.slice(this.cursor + 1);

                    this.dirty = true;

                }

                break;

            case "←":

                this.cursor = Math.max(0, this.cursor - 1);
                break;

            case "→":

                this.cursor = Math.min(
                    this.content.length,
                    this.cursor + 1
                );

                break;

            case "↑":

                this.moveVertical(-1);
                break;

            case "↓":

                this.moveVertical(1);
                break;

            default:

                if (key.length === 1) {

                    this.insert(key);

                }

                break;

        }

    }

}
