class FloppyDisk extends VirtualFileSystem {
  constructor() {
    super();

    this.storageKey = "vectron_floppy";
    this.capacity = 1440 * 1024;
    this.volume = "FLOPPY";

    this.inserted = false;
    this.writeProtected = false;
    this.bootable = false;

    this.root = this.createDirectory();
    this.onChange = null;

    this.restore();
  }

  load() {
    return this.createDirectory();
  }

  restore() {
    try {
      const saved = localStorage.getItem(this.storageKey);

      if (saved) {
        const disk = JSON.parse(saved);

        this.root = disk.root;
        this.volume = disk.volume;
        this.inserted = disk.inserted;
        this.writeProtected = disk.writeProtected;
        this.bootable = disk.bootable;
      }
    } catch (error) {
      console.error("Floppy load error:", error);
    }
  }

  save() {
    localStorage.setItem(
      this.storageKey,
      JSON.stringify({
        root: this.root,
        volume: this.volume,
        inserted: this.inserted,
        writeProtected: this.writeProtected,
        bootable: this.bootable,
      }),
    );
  }

  update() {
    if (this.onChange) {
      this.onChange();
    }
  }

  changeState(action) {
    const backup = JSON.stringify({
      root: this.root,
      volume: this.volume,
      inserted: this.inserted,
      writeProtected: this.writeProtected,
      bootable: this.bootable,
    });

    try {
      action();

      if (this.usedSpace() > this.capacity) {
        throw new Error("Insufficient disk space");
      }

      this.save();
    } catch (error) {
      Object.assign(this, JSON.parse(backup));
      throw error;
    }

    this.update();
  }

  checkInserted() {
    if (!this.inserted) {
      throw new Error("Drive A: not ready");
    }
  }

  checkWritable() {
    this.checkInserted();

    if (this.writeProtected) {
      throw new Error("Write protect error reading drive A:");
    }
  }

  insert() {
    if (this.inserted) {
      throw new Error("Disk already inserted");
    }

    this.changeState(() => {
      this.inserted = true;
    });
  }

  eject() {
    this.checkInserted();

    this.changeState(() => {
      this.inserted = false;
    });
  }

  transaction(action) {
    this.checkWritable();

    return super.transaction(action);
  }

  resolvePath(path, current = "\\") {
    this.checkInserted();

    path = path.toUpperCase().replace(/\//g, "\\");

    if (/^[A-Z]:/.test(path)) {
      if (!path.startsWith("A:\\")) {
        throw new Error("Invalid drive or path");
      }

      path = path.slice(2);
    }

    return super.resolvePath(path, current);
  }

  format() {
    this.checkWritable();

    if (!confirm("All data on drive A: will be lost. Continue?")) {
      return false;
    }

    this.changeState(() => {
      this.root = this.createDirectory();
      this.bootable = false;
    });

    return true;
  }

  setLabel(label) {
    this.checkWritable();

    label = label.toUpperCase();

    if (!/^[A-Z0-9_-]{1,11}$/.test(label)) {
      throw new Error("Invalid volume label");
    }

    this.changeState(() => {
      this.volume = label;
    });
  }

  toggleProtection() {
    this.checkInserted();

    this.changeState(() => {
      this.writeProtected = !this.writeProtected;
    });

    return this.writeProtected;
  }

  installSystem() {
    this.checkWritable();

    this.changeState(() => {
      this.root.children["COMMAND.COM"] = this.createFile("", 25307, true);

      this.root.children["VECDOS.SYS"] = this.createFile("", 32768, true);

      this.bootable = true;
    });
  }

  isBootable() {
    return (
      this.inserted &&
      this.bootable &&
      this.root.children["COMMAND.COM"]?.type === "file" &&
      this.root.children["VECDOS.SYS"]?.type === "file"
    );
  }

  exportDisk() {
    this.checkInserted();

    const data = {
      format: "VECTRON-FDD-1",
      volume: this.volume,
      writeProtected: this.writeProtected,
      bootable: this.bootable,
      root: this.root,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = this.volume + ".vfd";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  validateNode(node, depth = 0) {
    if (!node || depth > 32) {
      throw new Error("Invalid disk structure");
    }

    if (node.type === "file") {
      if (
        typeof node.content !== "string" ||
        typeof node.protected !== "boolean" ||
        (node.size !== null &&
          (!Number.isSafeInteger(node.size) ||
            node.size < new TextEncoder().encode(node.content).length))
      ) {
        throw new Error("Invalid file");
      }

      return;
    }

    if (
      node.type !== "directory" ||
      !node.children ||
      typeof node.children !== "object" ||
      Array.isArray(node.children)
    ) {
      throw new Error("Invalid directory");
    }

    Object.entries(node.children).forEach(([name, child]) => {
      if (!this.validName(name)) {
        throw new Error("Invalid file name");
      }

      this.validateNode(child, depth + 1);
    });
  }

  async importDisk(file) {
    if (this.inserted) {
      throw new Error("Eject current disk before importing");
    }

    if (file.size > 8 * 1024 * 1024) {
      throw new Error("Disk image too large");
    }

    const data = JSON.parse(await file.text());

    if (
      data.format !== "VECTRON-FDD-1" ||
      data.root?.type !== "directory" ||
      typeof data.volume !== "string" ||
      !/^[A-Z0-9_-]{1,11}$/.test(data.volume) ||
      typeof data.bootable !== "boolean" ||
      typeof data.writeProtected !== "boolean"
    ) {
      throw new Error("Invalid disk image");
    }

    this.validateNode(data.root);

    if (this.usedSpace(data.root) > this.capacity) {
      throw new Error("Disk capacity exceeded");
    }

    if (this.inserted) {
      throw new Error("Drive A: already occupied");
    }

    this.changeState(() => {
      this.root = data.root;
      this.volume = data.volume;
      this.bootable = data.bootable;
      this.writeProtected = data.writeProtected;
      this.inserted = true;
    });
  }
}
