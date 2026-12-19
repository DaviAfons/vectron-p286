
class VirtualFileSystem {

    constructor() {

        this.storageKey = "vectron_hdd";
        this.capacity = 20 * 1024 * 1024;
        this.volume = "VECTRON";

        this.root = this.load();

    }

    createFile(content = "", size = null, protectedFile = false) {

        return {

            type: "file",
            content: content,
            size: size,
            protected: protectedFile

        };

    }

    createDirectory() {

        return {

            type: "directory",
            children: {}

        };

    }

    factoryDisk() {

        const root = this.createDirectory();

        root.children["COMMAND.COM"] =
            this.createFile("", 25307, true);

        root.children["VECDOS.SYS"] =
            this.createFile("", 32768, true);

        root.children["README.TXT"] =
            this.createFile(

                "Welcome to the Vectron P-286.\n" +
                "Vectron Computer Corporation, 1989.\n\n" +
                "Operating System: VEC-DOS 1.0\n" +
                "Type HELP for available commands."

            );

        root.children["SYSTEM"] =
            this.createDirectory();

        root.children["SYSTEM"].children["CONFIG.SYS"] =
            this.createFile(

                "FILES=20\n" +
                "BUFFERS=10\n" +
                "DEVICE=VECDOS.SYS"

            );

        root.children["DOCUMENT"] =
            this.createDirectory();

        root.children["PROGRAMS"] =
            this.createDirectory();

        root.children["TEMP"] =
            this.createDirectory();

        return root;

    }

    load() {

        try {

            const saved =
                localStorage.getItem(this.storageKey);

            if (saved) {

                const disk = JSON.parse(saved);

                if (disk.type === "directory") {

                    return disk;

                }

            }

        } catch (error) {

            console.error("Disk load error:", error);

        }

        return this.factoryDisk();

    }

    save() {

        localStorage.setItem(

            this.storageKey,
            JSON.stringify(this.root)

        );

    }

    transaction(action) {

        const backup = JSON.stringify(this.root);

        try {

            const result = action();

            if (this.usedSpace() > this.capacity) {

                throw new Error("Insufficient disk space");

            }

            this.save();

            return result;

        } catch (error) {

            this.root = JSON.parse(backup);

            if (error.name === "QuotaExceededError") {

                throw new Error(
                    "Browser storage limit reached"
                );

            }

            throw error;

        }

    }

    validName(name) {

        return /^[A-Z0-9_-]{1,8}(\.[A-Z0-9_-]{1,3})?$/
            .test(name);

    }

    resolvePath(path, current = "\\") {

        path = path.toUpperCase().replace(/\//g, "\\");

        if (/^[A-Z]:/.test(path)) {

            if (!path.startsWith("C:\\")) {

                throw new Error("Invalid drive or path");

            }

            path = path.slice(2);

        }

        let parts = [];

        if (!path.startsWith("\\")) {

            parts = current.split("\\").filter(Boolean);

        }

        const items = path.split("\\");

        items.forEach(item => {

            if (item === "..") {

                parts.pop();

            } else if (item !== "." && item !== "") {

                parts.push(item);

            }

        });

        return parts;

    }

    getNode(parts) {

        let node = this.root;

        for (let i = 0; i < parts.length; i++) {

            if (
                node.type !== "directory" ||
                !Object.hasOwn(node.children, parts[i])
            ) {

                throw new Error("Path not found");

            }

            node = node.children[parts[i]];

        }

        return node;

    }

    getParent(path, current) {

        const parts = this.resolvePath(path, current);

        const name = parts.pop();

        if (!name || !this.validName(name)) {

            throw new Error("Invalid file or directory name");

        }

        const parent = this.getNode(parts);

        if (parent.type !== "directory") {

            throw new Error("Invalid directory");

        }

        return { parent, name };

    }

    changeDirectory(path, current) {

        const parts = this.resolvePath(path, current);

        const node = this.getNode(parts);

        if (node.type !== "directory") {

            throw new Error("Invalid directory");

        }

        return "\\" + parts.join("\\");

    }

    list(path, current) {

        const node = this.getNode(

            this.resolvePath(path, current)

        );

        if (node.type !== "directory") {

            throw new Error("Invalid directory");

        }

        return Object.entries(node.children);

    }

    mkdir(path, current) {

        this.transaction(() => {

            const { parent, name } =
                this.getParent(path, current);

            if (Object.hasOwn(parent.children, name)) {

                throw new Error("Directory already exists");

            }

            parent.children[name] =
                this.createDirectory();

        });

    }

    rmdir(path, current) {

        this.transaction(() => {

            const target = this.resolvePath(path, current);

            const active = this.resolvePath(current);

            if (
                target.length <= active.length &&
                target.every((part, i) => part === active[i])
            ) {

                throw new Error(
                    "Cannot remove current directory"
                );

            }

            const { parent, name } =
                this.getParent(path, current);

            const node = parent.children[name];

            if (!node || node.type !== "directory") {

                throw new Error("Directory not found");

            }

            if (Object.keys(node.children).length > 0) {

                throw new Error("Directory is not empty");

            }

            delete parent.children[name];

        });

    }

    write(path, content, current, append = false) {

        this.transaction(() => {

            const { parent, name } =
                this.getParent(path, current);

            const existing = parent.children[name];

            if (existing) {

                if (
                    existing.type !== "file" ||
                    existing.protected
                ) {

                    throw new Error("Access denied");

                }

                if (append) {

                    content = existing.content + content;

                }

            }

            parent.children[name] =
                this.createFile(content);

        });

    }

    read(path, current) {

        const node = this.getNode(

            this.resolvePath(path, current)

        );

        if (node.type !== "file") {

            throw new Error("File not found");

        }

        return node.content;

    }

    remove(path, current) {

        this.transaction(() => {

            const { parent, name } =
                this.getParent(path, current);

            const node = parent.children[name];

            if (!node || node.type !== "file") {

                throw new Error("File not found");

            }

            if (node.protected) {

                throw new Error("Access denied");

            }

            delete parent.children[name];

        });

    }

    copy(source, destination, current) {

        this.transaction(() => {

            const node = this.getNode(

                this.resolvePath(source, current)

            );

            if (node.type !== "file") {

                throw new Error("Invalid source file");

            }

            const { parent, name } =
                this.getParent(destination, current);

            if (Object.hasOwn(parent.children, name)) {

                throw new Error("Destination already exists");

            }

            parent.children[name] =

                this.createFile(
                    node.content,
                    node.size
                );

        });

    }

    rename(path, newName, current) {

        this.transaction(() => {

            newName = newName.toUpperCase();

            if (!this.validName(newName)) {

                throw new Error("Invalid name");

            }

            const { parent, name } =
                this.getParent(path, current);

            const node = parent.children[name];

            if (!node) {

                throw new Error("File not found");

            }

            if (node.protected) {

                throw new Error("Access denied");

            }

            const target = this.resolvePath(path, current);
            const active = this.resolvePath(current);

            if (
                node.type === "directory" &&
                target.length <= active.length &&
                target.every((part, i) => part === active[i])
            ) {

                throw new Error(
                    "Cannot rename current directory"
                );

            }

            if (Object.hasOwn(parent.children, newName)) {

                throw new Error("Name already exists");

            }

            parent.children[newName] = node;

            delete parent.children[name];

        });

    }

    fileSize(node) {

        if (node.size !== null &&
            node.size !== undefined) {

            return node.size;

        }

        return new TextEncoder()
            .encode(node.content).length;

    }

    usedSpace(node = this.root) {

        if (node.type === "file") {

            return this.fileSize(node);

        }

        let total = 0;

        Object.values(node.children).forEach(child => {

            total += this.usedSpace(child);

        });

        return total;

    }

    freeSpace() {

        return this.capacity - this.usedSpace();

    }

    tree(node = this.root, prefix = "") {

        let lines = [];

        const entries = Object.entries(node.children);

        entries.forEach(([name, child], index) => {

            const last = index === entries.length - 1;

            lines.push(

                prefix +
                (last ? "└── " : "├── ") +
                name

            );

            if (child.type === "directory") {

                lines = lines.concat(

                    this.tree(
                        child,
                        prefix + (last ? "    " : "│   ")
                    )

                );

            }

        });

        return lines;

    }

}
