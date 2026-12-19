class VecDOS {
  constructor(hardware, bios) {
    this.hardware = hardware;
    this.bios = bios;

    this.version = "1.0";
    this.drive = "C:";
    this.directory = "\\";

    this.hdd = new VirtualFileSystem();
    this.floppy = new FloppyDisk();
    this.fs = this.hdd;

    this.history = [];
    this.historyIndex = 0;

    this.onPrint = null;
    this.onClear = null;

    this.apps = null;
  }

  getPrompt() {
    return this.drive + this.directory + ">";
  }

  print(text = "") {
    if (this.onPrint) {
      this.onPrint(text);
    }
  }

  clear() {
    if (this.onClear) {
      this.onClear();
    }
  }

  selectBootDrive() {
    if (
      this.bios.config.bootOrder.startsWith("A:") &&
      this.floppy.isBootable()
    ) {
      return "A:";
    }

    return "C:";
  }

  start() {
    this.history = [];
    this.historyIndex = 0;

    this.switchDrive(this.selectBootDrive());

    if (this.drive === "A:") {
      this.hardware.floppyActivity();
    }

    this.clear();

    this.print("VECTRON DISK OPERATING SYSTEM");
    this.print("VEC-DOS Version " + this.version);
    this.print("Copyright (C) 1989 Vectron Corp.");
    this.print("");
    this.print("Starting VEC-DOS...");
    this.print("Boot device: " + this.drive);
    this.print("System ready.");
    this.print("");
    this.print("Type HELP for available commands.");
    this.print("");
  }

  execute(input) {
    input = input.trim();

    this.print(this.getPrompt() + input);

    if (input === "") {
      return;
    }

    this.history.push(input);
    this.historyIndex = this.history.length;

    const parts = input.split(/\s+/);
    const command = parts[0].toUpperCase();
    const args = parts.slice(1);

    const diskCommands = [
      "DIR",
      "CD",
      "MD",
      "MKDIR",
      "RD",
      "RMDIR",
      "TYPE",
      "DEL",
      "REN",
      "TREE",
      "CHKDSK",
      "ECHO",
      "VOL",
    ];

    const floppyCommands = [
      "A:",
      "INSERT",
      "EJECT",
      "FORMAT",
      "LABEL",
      "WRITEPROT",
      "DISKINFO",
      "SYS",
      "EXPORT",
      "IMPORT",
    ];

    if (diskCommands.includes(command)) {
      if (this.drive === "A:") {
        this.hardware.floppyActivity();
      } else {
        this.hardware.diskActivity();
      }
    }

    if (floppyCommands.includes(command)) {
      this.hardware.floppyActivity();
    }

    try {
      switch (command) {
        case "HELP":
          this.help();
          break;

        case "VER":
          this.print("VEC-DOS Version " + this.version);
          break;

        case "CLS":
          this.clear();
          return;

        case "MEM":
          this.memory(args[0]?.toUpperCase() === "/D");

          break;

        case "DATE":
          this.print("Current date: " + this.bios.config.date);
          break;

        case "TIME":
          this.print("Current time: " + this.bios.config.time);
          break;

        case "ECHO":
          this.echo(input.slice(4).trimStart());
          break;

        case "SYSINFO":
          this.systemInfo();
          break;

        case "VOL":
          if (this.drive === "A:") {
            this.floppy.checkInserted();
          }

          this.print("Volume in drive " + this.drive + " is " + this.fs.volume);
          break;

        case "DIR":
          this.listDirectory(args[0] || "");
          break;

        case "CD":
          if (args.length === 0) {
            this.print(this.drive + this.directory);
          } else {
            this.directory = this.fs.changeDirectory(args[0], this.directory);
          }
          break;

        case "MD":
        case "MKDIR":
          this.fs.mkdir(args[0] || "", this.directory);
          break;

        case "RD":
        case "RMDIR":
          this.fs.rmdir(args[0] || "", this.directory);
          break;

        case "TYPE":
          if (!args[0]) {
            throw new Error("File name required");
          }

          this.print(this.fs.read(args[0], this.directory));
          break;

        case "DEL":
          this.fs.remove(args[0] || "", this.directory);
          break;

        case "COPY":
          if (args.length !== 2) {
            throw new Error("Usage: COPY source destination");
          }

          this.copyFile(args[0], args[1]);
          break;

        case "REN":
          if (args.length !== 2) {
            throw new Error("Usage: REN oldname newname");
          }

          this.fs.rename(args[0], args[1], this.directory);
          break;

        case "TREE":
          if (this.drive === "A:") {
            this.floppy.checkInserted();
          }

          this.print(this.drive + "\\");

          this.fs.tree().forEach((line) => {
            this.print(line);
          });
          break;

        case "CHKDSK":
          this.checkDisk();
          break;

        case "A:":
          this.switchDrive("A:");
          break;

        case "C:":
          this.switchDrive("C:");
          break;

        case "INSERT":
          this.floppy.insert();
          this.print("Disk inserted in drive A:");
          break;

        case "EJECT":
          this.ejectFloppy();
          break;

        case "FORMAT":
          if (args[0]?.toUpperCase() !== "A:") {
            throw new Error("Usage: FORMAT A:");
          }

          if (this.floppy.format()) {
            if (this.drive === "A:") {
              this.directory = "\\";
            }

            this.print("Formatting 1.44 MB...");
            this.print("Format complete.");
            this.print("1474560 bytes available");
          } else {
            this.print("Format cancelled.");
          }
          break;

        case "LABEL":
          if (!args[0]) {
            this.floppy.checkInserted();
            this.print("Volume label: " + this.floppy.volume);
          } else {
            this.floppy.setLabel(args[0]);
            this.print("Volume label updated.");
          }
          break;

        case "WRITEPROT": {
          const protection = this.floppy.toggleProtection();

          this.print("Write protection: " + (protection ? "ON" : "OFF"));
          break;
        }

        case "DISKINFO":
          this.floppyInfo();
          break;

        case "SYS":
          if (args[0]?.toUpperCase() !== "A:") {
            throw new Error("Usage: SYS A:");
          }

          this.floppy.installSystem();
          this.print("System transferred.");
          break;

        case "EXPORT":
          this.floppy.exportDisk();
          this.print("Disk image export requested.");
          break;

        case "IMPORT":
          if (this.floppy.inserted) {
            throw new Error("Eject current disk first");
          }

          document.getElementById("floppy-import").click();
          break;

        case "REBOOT":
          this.hardware.reset();
          return;

        case "SHUTDOWN":
          this.hardware.shutdown();
          return;

        case "EDIT":
        case "CALC":
        case "FILEMAN":
        case "DIAG":
          this.apps.open(command, args[0] || "");

          return;

        case "APPS":
          this.print("VECTRON PRODUCTIVITY SUITE");
          this.print("--------------------------");
          this.print("EDIT     VEC-EDIT 1.0");
          this.print("CALC     VEC-CALC 1.0");
          this.print("FILEMAN  VEC-FILE 1.0");
          this.print("DIAG     VEC-DIAG 1.0");

          break;

        case "BATTERY":
          this.batteryInfo();

          break;

        case "POWERINFO":
          this.powerInfo();

          break;

        case "AC":
          if (args[0]?.toUpperCase() === "ON") {
            this.hardware.battery.connect();

            this.print("AC adapter connected.");
          } else if (args[0]?.toUpperCase() === "OFF") {
            this.hardware.battery.disconnect();

            if (!this.hardware.isRunning()) {
              return;
            }

            this.print("AC adapter disconnected.");
          } else {
            throw new Error("Usage: AC ON or AC OFF");
          }

          break;

        case "STATUS":
          this.hardwareStatus();

          break;

        case "TEMP":
          this.print(
            "CPU temperature: " +
              Math.round(this.hardware.faults.temperature) +
              " C",
          );

          break;

        case "FAULTS":
          this.listFaults();

          break;

        case "FAULT":
          if (!args[0]) {
            throw new Error("Usage: FAULT component");
          }

          this.hardware.faults.inject(args[0]);

          this.print("Fault injected.");

          break;

        case "REPAIR":
          if (!args[0]) {
            throw new Error("Usage: REPAIR component");
          }

          this.hardware.faults.repair(args[0]);

          this.print("Repair completed.");

          break;

        case "FAULTMODE":
          if (args[0]?.toUpperCase() === "ON") {
            this.hardware.faults.setRandomMode(true);
          } else if (args[0]?.toUpperCase() === "OFF") {
            this.hardware.faults.setRandomMode(false);
          } else {
            throw new Error("Usage: FAULTMODE ON or OFF");
          }

          break;

        case "SERVICE":
          this.onService();

          return;

        case "TERM":
          this.apps.open("TERM");

          return;

        case "MODEM":
          this.modemInfo();

          break;

        case "SERIAL":
          this.serialInfo();

          break;

        case "MODE":
          if (args.length !== 2) {
            throw new Error("Usage: MODE COM1 2400");
          }

          if (this.modem.state !== "IDLE" && this.modem.state !== "OFF") {
            throw new Error("Modem is busy");
          }

          this.serial.configure(args[0], args[1]);

          this.modem.port = args[0].toUpperCase();

          this.print("Serial port configured.");

          break;

        case "BBS":
          this.print("VECTRON COMMUNICATION NETWORK");

          this.print("--------------------------------");

          this.print("Vectron BBS: 555-1989");

          this.print("Speed: 300 - 2400 bps");

          this.print("Use TERM to connect.");

          break;

        default:
          this.print("Bad command or file name");
          break;
      }
    } catch (error) {
      this.print(error.message);
    }

    this.print("");
  }

  help() {
    this.print("VEC-DOS COMMAND REFERENCE");
    this.print("-------------------------");

    const commands = [
      "HELP      List commands",
      "VER       System version",
      "CLS       Clear screen",
      "MEM       Memory information",
      "DATE      System date",
      "TIME      System time",
      "ECHO      Display message",
      "SYSINFO   Computer information",
      "VOL       Disk volume",
      "DIR       Directory listing",
      "CD        Change directory",
      "MD        Create directory",
      "MKDIR     Create directory",
      "RD        Remove directory",
      "RMDIR     Remove directory",
      "TYPE      Read file",
      "COPY      Copy file",
      "REN       Rename file",
      "DEL       Delete file",
      "TREE      Directory tree",
      "CHKDSK    Check disk space",
      "ECHO >    Write file",
      "ECHO >>   Append to file",
      "A:        Select floppy drive",
      "C:        Select hard disk",
      "INSERT    Insert floppy disk",
      "EJECT     Eject floppy disk",
      "FORMAT    Format floppy disk",
      "LABEL     Change floppy label",
      "WRITEPROT Toggle write protection",
      "DISKINFO  Floppy information",
      "SYS       Transfer system files",
      "EXPORT    Export disk image",
      "IMPORT    Import disk image",
      "REBOOT    Restart computer",
      "SHUTDOWN  Turn off computer",
      "APPS      List applications",
      "EDIT      Text editor",
      "CALC      Calculator",
      "FILEMAN   File manager",
      "DIAG      Hardware diagnostics",
      "MEM /D    Memory allocation table",
      "BATTERY   Battery information",
      "POWERINFO Power management",
      "AC ON     Connect AC adapter",
      "AC OFF    Disconnect AC adapter",
      "STATUS    Hardware status",
      "TEMP      CPU temperature",
      "FAULTS    Hardware fault report",
      "FAULT     Inject component fault",
      "REPAIR    Repair component",
      "FAULTMODE Random fault control",
      "SERVICE   Technical maintenance",
      "TERM      Communication terminal",
      "MODEM     Modem information",
      "SERIAL    Serial port information",
      "MODE      Configure serial port",
      "BBS       BBS telephone directory",
    ];

    commands.forEach((command) => {
      this.print(command);
    });
  }

  memory(detail = false) {
    const mem = this.hardware.memory;

    const info = mem.getInformation();

    this.print("VECTRON MEMORY MANAGER");
    this.print("--------------------------------");

    this.print("Total memory:       " + info.total + " KB");
    this.print("Conventional:       " + info.conventional + " KB");
    this.print("Extended:           " + info.extended + " KB");
    this.print("");

    this.print("Used conventional:  " + info.used + " KB");
    this.print("Free conventional:  " + info.free + " KB");

    this.print("");

    if (detail) {
      this.print("MEMORY ALLOCATION TABLE");
      this.print("--------------------------------");

      mem.list().forEach(([name, size]) => {
        this.print(name.padEnd(22) + size + " KB");
      });

      this.print("--------------------------------");
    }
  }

  systemInfo() {
    const specs = this.hardware.getSpecifications();

    this.print("SYSTEM INFORMATION");
    this.print("------------------");
    this.print("Manufacturer: " + specs.manufacturer);
    this.print("Model: " + specs.model);
    this.print("Year: " + specs.year);
    this.print("CPU: " + specs.processor);
    this.print("Frequency: " + specs.frequency + " MHz");
    this.print("RAM: " + specs.ram + " KB");
    this.print("HDD: " + specs.hardDisk + " MB");
    this.print("FDD: 1.44 MB");
    this.print("BIOS: " + this.bios.version);
    this.print("OS: VEC-DOS " + this.version);
  }

  listDirectory(path = "") {
    const entries = this.fs.list(path, this.directory);

    const directory = this.fs.changeDirectory(path, this.directory);

    let files = 0;
    let directories = 0;
    let bytes = 0;

    this.print("Volume in drive " + this.drive + " is " + this.fs.volume);

    this.print("Directory of " + this.drive + directory);
    this.print("");

    entries.forEach(([name, node]) => {
      if (node.type === "directory") {
        directories++;

        this.print(name.padEnd(14) + "<DIR>");
      } else {
        files++;

        const size = this.fs.fileSize(node);

        bytes += size;

        this.print(name.padEnd(14) + String(size).padStart(10));
      }
    });

    this.print("");
    this.print(files + " File(s) " + bytes + " bytes");
    this.print(directories + " Dir(s)");
    this.print(this.fs.freeSpace() + " bytes free");
  }

  echo(text) {
    const redirect = text.match(/^(.*?)\s*(>>|>)\s*(\S+)\s*$/);

    if (redirect) {
      const content = redirect[1];
      const operator = redirect[2];
      const fileName = redirect[3];

      this.fs.write(
        fileName,
        content + "\n",
        this.directory,
        operator === ">>",
      );

      this.print("File saved.");
    } else {
      this.print(text);
    }
  }

  checkDisk() {
    if (this.drive === "A:") {
      this.floppy.checkInserted();
    }

    this.print("VECTRON DISK CHECK UTILITY");
    this.print("--------------------------");
    this.print("Volume: " + this.fs.volume);
    this.print("Drive: " + this.drive);
    this.print("");
    this.print(this.fs.capacity + " bytes total disk space");
    this.print(this.fs.usedSpace() + " bytes used");
    this.print(this.fs.freeSpace() + " bytes available");
    this.print("");
    this.print("Disk check complete.");
  }

  switchDrive(drive) {
    drive = drive.toUpperCase();

    if (drive === "A:") {
      this.floppy.checkInserted();
      this.fs = this.floppy;
    } else if (drive === "C:") {
      this.fs = this.hdd;
    } else {
      throw new Error("Invalid drive specification");
    }

    this.drive = drive;
    this.directory = "\\";
  }

  resolveDrive(path) {
    let drive = this.drive;
    let current = this.directory;

    if (/^[A-Z]:/i.test(path)) {
      drive = path.slice(0, 2).toUpperCase();
      path = path.slice(2);

      if (drive !== this.drive) {
        current = "\\";
      }
    }

    let fs;

    if (drive === "A:") {
      fs = this.floppy;
      fs.checkInserted();
    } else if (drive === "C:") {
      fs = this.hdd;
    } else {
      throw new Error("Invalid drive");
    }

    return { fs, path, current };
  }

  copyFile(source, destination) {
    const from = this.resolveDrive(source);
    const to = this.resolveDrive(destination);

    const node = from.fs.getNode(from.fs.resolvePath(from.path, from.current));

    if (node.type !== "file") {
      throw new Error("Invalid source file");
    }

    to.fs.transaction(() => {
      const { parent, name } = to.fs.getParent(to.path, to.current);

      if (Object.hasOwn(parent.children, name)) {
        throw new Error("Destination already exists");
      }

      parent.children[name] = to.fs.createFile(node.content, node.size);
    });

    if (from.fs === this.floppy || to.fs === this.floppy) {
      this.hardware.floppyActivity();
    }

    if (from.fs === this.hdd || to.fs === this.hdd) {
      this.hardware.diskActivity();
    }

    this.print("1 file(s) copied.");
  }

  floppyInfo() {
    this.print("VECTRON FD-144");
    this.print("--------------------------");
    this.print("Drive: A:");

    this.print("Status: " + (this.floppy.inserted ? "READY" : "NO DISK"));

    if (!this.floppy.inserted) {
      return;
    }

    this.print("Volume: " + this.floppy.volume);
    this.print("Capacity: 1474560 bytes");
    this.print("Used: " + this.floppy.usedSpace() + " bytes");
    this.print("Free: " + this.floppy.freeSpace() + " bytes");

    this.print(
      "Write protection: " + (this.floppy.writeProtected ? "ON" : "OFF"),
    );

    this.print("Bootable: " + (this.floppy.isBootable() ? "YES" : "NO"));
  }

  ejectFloppy() {
    this.floppy.eject();

    if (this.drive === "A:") {
      this.switchDrive("C:");
    }

    this.print("Disk ejected.");
  }

  previousCommand() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
    }

    return this.history[this.historyIndex] || "";
  }

  nextCommand() {
    if (this.historyIndex < this.history.length) {
      this.historyIndex++;
    }

    return this.history[this.historyIndex] || "";
  }

  batteryInfo() {
    const battery = this.hardware.battery;

    this.print("VECTRON BATTERY MONITOR");
    this.print("--------------------------------");

    this.print("Model: BP-120");
    this.print("Technology: NiCd");
    this.print("Voltage: 12 V");
    this.print("Capacity: 2000 mAh");
    this.print("");

    this.print("Charge: " + battery.getLevel() + "%");
    this.print("Status: " + battery.getStatus());

    this.print("Remaining time: " + battery.remainingMinutes() + " min");

    this.print("Equivalent cycles: " + battery.cycles.toFixed(2));
  }

  powerInfo() {
    const battery = this.hardware.battery;

    this.print("VECTRON POWER MANAGEMENT");
    this.print("--------------------------------");

    this.print(
      "AC adapter: " + (battery.connected ? "CONNECTED" : "DISCONNECTED"),
    );

    this.print("Power source: " + (battery.connected ? "AC POWER" : "BATTERY"));

    this.print("Battery: " + battery.getLevel() + "%");
    this.print("Status: " + battery.getStatus());
    this.print("System state: " + this.hardware.state);
  }

  hardwareStatus() {
    const faults = this.hardware.faults;

    this.print("VECTRON HARDWARE STATUS");
    this.print("--------------------------------");

    Object.entries(faults.components).forEach(([name, failed]) => {
      this.print(name.padEnd(20) + (failed ? "FAULT" : "OK"));
    });

    this.print("");

    this.print("CPU temperature: " + Math.round(faults.temperature) + " C");

    this.print("Operating time: " + faults.uptime + " seconds");

    this.print("Detected faults: " + faults.count());

    this.print("Random faults: " + (faults.randomEnabled ? "ON" : "OFF"));
  }

  listFaults() {
    const faults = this.hardware.faults;

    this.print("VECTRON FAULT REPORT");
    this.print("--------------------------------");

    if (faults.count() === 0) {
      this.print("No hardware faults detected.");
    } else {
      Object.entries(faults.components).forEach(([name, failed]) => {
        if (failed) {
          this.print(name + ": FAILURE");
        }
      });
    }

    this.print("");
    this.print("RECENT SERVICE EVENTS");
    this.print("--------------------------------");

    faults.events.slice(-10).forEach((event) => {
      this.print("[" + event.time + "] " + event.message);
    });
  }

  serialInfo() {
    this.print("VECTRON SERIAL CONTROLLER");

    this.print("--------------------------------");

    this.serial.list().forEach(([name, port]) => {
      this.print("Port: " + name);

      this.print("Address: " + port.address + "h");

      this.print("IRQ: " + port.irq);

      this.print("Baud: " + port.baud);

      this.print("Status: ENABLED");

      this.print("");
    });
  }

  modemInfo() {
    this.print("VECTRON VM-2400");

    this.print("--------------------------------");

    this.print("Firmware: 1.0");

    this.print("Interface: RS-232");

    this.print("Port: " + this.modem.port);

    this.print("Baud: " + this.serial.getPort(this.modem.port).baud);

    this.print("State: " + this.modem.state);

    this.print("Carrier: " + (this.modem.leds.CD ? "DETECTED" : "NONE"));

    this.print("Speaker: " + (this.modem.sound ? "ON" : "OFF"));
  }
}

VecDOS.prototype.about = function () {

    this.print("================================");
    this.print("       VECTRON P-286");
    this.print("       PORTABLE COMPUTER");
    this.print("================================");
    this.print("");
    this.print("Model year: 1989");
    this.print("Processor: Intel 80286");
    this.print("Frequency: 12 MHz");
    this.print("RAM: 1024 KB");
    this.print("HDD: 20 MB");
    this.print("FDD: 1.44 MB");
    this.print("BIOS: Vectron 1.04");
    this.print("OS: VEC-DOS 1.0");
    this.print("Modem: VM-2400");
    this.print("");
    this.print("SIMULATOR INFORMATION");
    this.print("--------------------------------");
    this.print("Version: 1.0.0");
    this.print("Developer: Davi Afonso");
    this.print("Copyright (C) 2026");
    this.print("");
    this.print("Fictional computer simulation.");
    this.print("");
    this.print("Computing Without Boundaries");

};

const originalDOSExecute = VecDOS.prototype.execute;

VecDOS.prototype.execute = function (input) {

    if (input.trim().toUpperCase() === "ABOUT") {

        this.print(this.getPrompt() + input);

        this.history.push(input);

        this.historyIndex = this.history.length;

        this.about();

        this.print("");

        return;
    }

    return originalDOSExecute.call(this, input);

};

const originalDOSHelp = VecDOS.prototype.help;

VecDOS.prototype.help = function () {

    originalDOSHelp.call(this);

    this.print("ABOUT     Simulator information");

};