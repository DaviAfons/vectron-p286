class VecTerminal {
  constructor(manager, dos) {
    this.manager = manager;
    this.dos = dos;

    this.modem = dos.modem;
    this.bbs = dos.bbs;

    this.buffer = "";

    this.lines = [];

    this.modem.powerOn();

    this.modem.onOutput = (text) => {
      this.print(text);
    };

    this.bbs.onOutput = (text) => {
      this.modem.activity("RD");

      this.print(text);
    };

    this.modem.onConnect = () => {
      this.bbs.connect();
    };

    this.modem.onDisconnect = () => {
      this.bbs.disconnect();
    };

    this.bbs.onHangup = () => {
      this.modem.hangup();
    };

    this.lines.push(
      "VEC-TERM Version 1.0",

      "Vectron Communication Software",

      "========================================",

      "",

      "Modem: " + this.modem.model,

      "Port: " + this.modem.port,

      "Baud: " + this.modem.serial.getPort(this.modem.port).baud,

      "",

      "Type AT to test modem.",

      "BBS number: 555-1989",

      "",
    );
  }

  print(text) {
    this.lines.push(text);

    if (this.lines.length > 100) {
      this.lines = this.lines.slice(-100);
    }

    this.manager.render();
  }

  execute() {
    const command = this.buffer;

    this.buffer = "";

    if (this.modem.echo) {
      this.print("> " + command);
    }

    if (this.modem.state === "CONNECTED" && command.trim() !== "+++") {
      this.modem.activity("SD");

      try {
        this.bbs.receive(command);
      } catch (error) {
        this.print(error.message);
      }
    } else {
      this.modem.execute(command);
    }
  }

  render() {
    return [
      "VEC-TERM | " + this.modem.port + " | " + this.modem.state,

      "========================================",

      ...this.lines.slice(-17),

      "",

      "> " + this.buffer + "█",

      "----------------------------------------",

      "F2 DIAL  F5 HANGUP  F8 CLS  ESC EXIT",
    ].join("\n");
  }

  handleKey(key) {
    switch (key) {
      case "ENTER":
        this.execute();

        break;

      case "BKSP":
        this.buffer = this.buffer.slice(0, -1);

        break;

      case "SPACE":
        if (this.buffer.length < 127) {
          this.buffer += " ";
        }

        break;

      case "F2":
        this.modem.execute("ATDT5551989");

        break;

      case "F5":
        this.modem.hangup();

        break;

      case "F8":
        this.lines = [];

        break;

      case "ESC":
        this.dispose();

        this.manager.close();

        break;

      default:
        if (key.length === 1 && this.buffer.length < 127) {
          this.buffer += key;
        }

        break;
    }
  }

  dispose() {
    this.modem.onOutput = null;

    this.modem.hangup(false);

    this.bbs.disconnect();

    this.modem.onConnect = null;
    this.modem.onDisconnect = null;

    this.bbs.onOutput = null;
    this.bbs.onHangup = null;
  }
}
