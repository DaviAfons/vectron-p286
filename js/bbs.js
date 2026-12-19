class VectronBBS {
  constructor(dos) {
    this.dos = dos;

    this.storageKey = "vectron_bbs_messages";

    this.online = false;

    this.state = "LOGIN";

    this.username = "";

    this.onOutput = null;
    this.onHangup = null;

    this.messages = [
      {
        author: "SYSOP",
        text: "Welcome to the Vectron BBS!",
      },

      {
        author: "TECHSUP",
        text: "VEC-DOS 1.0 is now available.",
      },
    ];

    this.files = {
      "WELCOME.TXT":
        "Welcome to Vectron BBS.\n" +
        "Established in 1989.\n" +
        "Computing Without Boundaries.\n",

      "MODEM.TXT":
        "VM-2400 USER GUIDE\n\n" +
        "AT - Test modem\n" +
        "ATDT - Dial number\n" +
        "ATH - Hang up\n" +
        "+++ - Command mode\n" +
        "ATO - Return online\n",

      "P286.TXT":
        "VECTRON P-286 PORTABLE\n\n" +
        "Intel 80286 - 12 MHz\n" +
        "1024 KB RAM\n" +
        "20 MB Hard Disk\n" +
        "1.44 MB Floppy Disk\n",

      "DOSHELP.TXT":
        "VEC-DOS QUICK REFERENCE\n\n" +
        "DIR - List files\n" +
        "TYPE - Read file\n" +
        "COPY - Copy file\n" +
        "MEM - Memory information\n" +
        "STATUS - Hardware status\n",
    };

    this.load();
  }

  load() {
    try {
      const saved = localStorage.getItem(this.storageKey);

      if (saved) {
        const messages = JSON.parse(saved);

        if (Array.isArray(messages)) {
          this.messages = messages.slice(-100);
        }
      }
    } catch (error) {
      console.error("BBS load error:", error);
    }
  }

  save() {
    localStorage.setItem(
      this.storageKey,

      JSON.stringify(this.messages),
    );
  }

  print(text = "") {
    if (this.onOutput) {
      this.onOutput(text);
    }
  }

  connect() {
    this.online = true;

    this.state = "LOGIN";

    this.username = "";

    this.print("");

    this.print("========================================");

    this.print("        VECTRON BULLETIN BOARD");

    this.print("             SYSTEM 1.0");

    this.print("========================================");

    this.print("Vectron Computer Corporation");

    this.print("Online since 1989");

    this.print("");

    this.print("Enter your username:");
  }

  disconnect() {
    this.online = false;

    this.state = "LOGIN";

    this.username = "";
  }

  menu() {
    this.state = "MENU";

    this.print("");

    this.print("VECTRON BBS - MAIN MENU");

    this.print("----------------------------------------");

    this.print("[1] System information");

    this.print("[2] Read messages");

    this.print("[3] Post message");

    this.print("[4] File library");

    this.print("[5] Download file");

    this.print("[6] Log off");

    this.print("");

    this.print("Select option:");
  }

  receive(input) {
    if (!this.online) {
      return;
    }

    input = input.trim();

    switch (this.state) {
      case "LOGIN":
        if (!/^[A-Z0-9_-]{1,16}$/i.test(input)) {
          this.print("Invalid username.");

          return;
        }

        this.username = input.toUpperCase();

        this.print("");

        this.print("Welcome, " + this.username + "!");

        this.menu();

        break;

      case "MESSAGE":
        if (input.length === 0) {
          this.print("Message cancelled.");
        } else {
          this.messages.push({
            author: this.username,

            text: input.slice(0, 120),
          });

          this.messages = this.messages.slice(-100);

          this.save();

          this.print("Message posted.");
        }

        this.menu();

        break;

      case "DOWNLOAD":
        this.download(input);

        this.menu();

        break;

      case "MENU":
        this.handleMenu(input);

        break;
    }
  }

  handleMenu(option) {
    switch (option) {
      case "1":
        this.print("");

        this.print("VECTRON COMMUNICATION NETWORK");

        this.print("Node: VECTRON-01");

        this.print("Modem: VM-2400");

        this.print("System operator: SYSOP");

        this.print("Location: Vectron Headquarters");

        this.menu();

        break;

      case "2":
        this.print("");

        this.print("MESSAGE BOARD");

        this.print("----------------------------------------");

        this.messages.slice(-10).forEach((message, index) => {
          this.print(
            String(index + 1) + ". " + message.author + ": " + message.text,
          );
        });

        this.menu();

        break;

      case "3":
        this.state = "MESSAGE";

        this.print("Enter message (120 characters):");

        break;

      case "4":
        this.print("");

        this.print("VECTRON FILE LIBRARY");

        this.print("----------------------------------------");

        Object.entries(this.files).forEach(([name, content]) => {
          this.print(
            name.padEnd(16) +
              new TextEncoder().encode(content).length +
              " bytes",
          );
        });

        this.menu();

        break;

      case "5":
        this.state = "DOWNLOAD";

        this.print("Enter filename and drive:");

        this.print("Example: MODEM.TXT C:");

        break;

      case "6":
        this.print("Thank you for calling.");

        this.print("Goodbye, " + this.username + ".");

        if (this.onHangup) {
          this.onHangup();
        }

        break;

      default:
        this.print("Invalid selection.");

        this.menu();

        break;
    }
  }

  download(input) {
    try {
      const parts = input.toUpperCase().split(/\s+/);

      const filename = parts[0];

      const drive = parts[1] || "C:";

      if (!Object.hasOwn(this.files, filename)) {
        throw new Error("Remote file not found");
      }

      if (drive !== "C:" && drive !== "A:") {
        throw new Error("Invalid destination drive");
      }

      const destination = this.dos.resolveDrive(drive + "\\" + filename);

      const fs = destination.fs;

      const path = destination.path;

      const current = destination.current;

      const { parent, name } = fs.getParent(path, current);

      if (Object.hasOwn(parent.children, name)) {
        if (!confirm("Overwrite " + filename + "?")) {
          this.print("Transfer cancelled.");

          return;
        }
      }

      fs.write(
        path,

        this.files[filename],

        current,
      );

      if (drive === "A:") {
        this.dos.hardware.floppyActivity();
      } else {
        this.dos.hardware.diskActivity();
      }

      this.print("");

      this.print("Receiving " + filename + "...");

      this.print("Transfer complete.");

      this.print("Saved to " + drive + "\\" + filename);
    } catch (error) {
      this.print("Transfer error: " + error.message);
    }
  }
}
