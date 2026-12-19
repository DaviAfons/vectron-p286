class ModemController {
  constructor(hardware, serial) {
    this.hardware = hardware;
    this.serial = serial;

    this.model = "VM-2400";

    this.powered = false;

    this.state = "OFF";

    this.port = "COM1";

    this.echo = true;
    this.sound = true;

    this.autoAnswer = false;

    this.number = "";

    this.timers = [];

    this.activityTimers = {};

    this.leds = {
      PWR: false,
      AA: false,
      CD: false,
      OH: false,
      RD: false,
      SD: false,
    };

    this.onUpdate = null;
    this.onOutput = null;
    this.onConnect = null;
    this.onDisconnect = null;
  }

  update() {
    this.leds.PWR = this.powered;

    this.leds.AA = this.powered && this.autoAnswer;

    this.leds.CD = this.state === "CONNECTED" || this.state === "COMMAND";

    this.leds.OH = this.state === "DIALING" || this.leds.CD;

    if (this.onUpdate) {
      this.onUpdate();
    }
  }

  output(text) {
    this.activity("RD");

    if (this.onOutput) {
      this.onOutput(text);
    }
  }

  schedule(callback, delay) {
    const timer = setTimeout(() => {
      callback();
    }, delay);

    this.timers.push(timer);
  }

  cancelTimers() {
    this.timers.forEach((timer) => {
      clearTimeout(timer);
    });

    this.timers = [];
  }

  activity(name) {
    if (!this.powered) {
      return;
    }

    clearTimeout(this.activityTimers[name]);

    this.leds[name] = true;

    this.update();

    this.activityTimers[name] = setTimeout(() => {
      this.leds[name] = false;

      this.update();
    }, 180);
  }

  powerOn() {
    if (this.powered) {
      return;
    }

    this.powered = true;

    this.state = "IDLE";

    this.update();
  }

  powerOff() {
    this.hangup(false);

    this.powered = false;

    this.state = "OFF";

    Object.values(this.activityTimers).forEach((timer) => clearTimeout(timer));

    Object.keys(this.leds).forEach((name) => {
      this.leds[name] = false;
    });

    this.update();
  }

  toggle() {
    if (this.powered) {
      this.powerOff();
    } else {
      this.powerOn();
    }
  }

  tone(frequency, duration) {
    if (this.sound && this.powered) {
      this.hardware.speaker.beep(frequency, duration);
    }
  }

  dial(number) {
    if (this.state !== "IDLE") {
      this.output("ERROR");

      return;
    }

    this.number = number;

    this.state = "DIALING";

    this.update();

    this.output("DIALING " + number + "...");

    this.tone(425, 500);

    this.schedule(() => {
      this.tone(697, 180);
    }, 650);

    this.schedule(() => {
      this.tone(1209, 180);
    }, 900);

    this.schedule(() => {
      this.tone(440, 650);
    }, 1500);

    this.schedule(() => {
      this.tone(2100, 350);
    }, 2600);

    this.schedule(() => {
      this.tone(1200, 250);
    }, 3100);

    this.schedule(() => {
      this.tone(2400, 350);
    }, 3500);

    this.schedule(() => {
      if (number === "5551989") {
        this.state = "CONNECTED";

        const baud = this.serial.getPort(this.port).baud;

        this.update();

        this.output("CONNECT " + baud);

        if (this.onConnect) {
          this.onConnect(number);
        }
      } else {
        this.state = "IDLE";

        this.number = "";

        this.update();

        this.output("NO CARRIER");
      }
    }, 4200);
  }

  hangup(report = true) {
    this.cancelTimers();

    const wasConnected = this.state === "CONNECTED" || this.state === "COMMAND";

    this.state = this.powered ? "IDLE" : "OFF";

    this.number = "";

    this.update();

    if (wasConnected && this.onDisconnect) {
      this.onDisconnect();
    }

    if (report) {
      this.output("NO CARRIER");
    }
  }

  execute(input) {
    if (!this.powered) {
      this.output("MODEM OFFLINE");

      return;
    }

    const command = input.trim().toUpperCase();

    this.activity("SD");

    if (command === "+++") {
      if (this.state === "CONNECTED") {
        this.state = "COMMAND";

        this.update();

        this.output("OK");
      }

      return;
    }

    if (this.state === "DIALING") {
      if (command === "ATH") {
        this.hangup();
      } else {
        this.output("BUSY");
      }

      return;
    }

    switch (command) {
      case "AT":
        this.output("OK");

        break;

      case "ATI":

      case "ATI0":
        this.output("VECTRON VM-2400");

        this.output("Firmware Version 1.0");

        this.output("OK");

        break;

      case "ATZ":
        this.hangup(false);

        this.echo = true;
        this.sound = true;
        this.autoAnswer = false;

        this.update();

        this.output("OK");

        break;

      case "ATH":

      case "ATH0":
        this.hangup();

        break;

      case "ATO":
        if (this.state === "COMMAND") {
          this.state = "CONNECTED";

          this.update();

          this.output("CONNECT " + this.serial.getPort(this.port).baud);
        } else {
          this.output("NO CARRIER");
        }

        break;

      case "ATE0":
        this.echo = false;

        this.output("OK");

        break;

      case "ATE1":
        this.echo = true;

        this.output("OK");

        break;

      case "ATM0":
        this.sound = false;

        this.output("OK");

        break;

      case "ATM1":
        this.sound = true;

        this.output("OK");

        break;

      case "ATS0=0":
        this.autoAnswer = false;

        this.update();

        this.output("OK");

        break;

      case "ATS0=1":
        this.autoAnswer = true;

        this.update();

        this.output("OK");

        break;

      default:
        if (/^ATD[TP]?[0-9-]+$/.test(command)) {
          const number = command

            .replace(/^ATD[TP]?/, "")

            .replace(/-/g, "");

          this.dial(number);
        } else {
          this.output("ERROR");
        }

        break;
    }
  }
}
