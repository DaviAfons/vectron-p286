class ServiceController {
  constructor(hardware, faults) {
    this.hardware = hardware;
    this.faults = faults;

    this.active = false;
    this.selected = 0;

    this.message = "Select a component.";

    this.components = ["CPU", "RAM", "CMOS", "HDD", "FDD", "OS", "KEYBOARD"];

    this.onRender = null;
    this.onExit = null;
  }

  open() {
    this.active = true;
    this.selected = 0;

    this.message = "Service mode ready.";

    this.render();
  }

  render() {
    if (!this.active) {
      return;
    }

    const lines = [
      "VECTRON TECHNICAL SERVICE",
      "Maintenance Utility Version 1.0",
      "========================================",
      "",
      "COMPONENT              STATUS",
      "----------------------------------------",
    ];

    this.components.forEach((name, index) => {
      const cursor = index === this.selected ? "> " : "  ";

      const status = this.faults.hasFault(name) ? "FAULT" : "OK";

      lines.push(cursor + name.padEnd(21) + status);
    });

    lines.push(
      "",
      "CPU TEMP: " + Math.round(this.faults.temperature) + " C",

      "FAULTS: " + this.faults.count(),

      "RANDOM MODE: " + (this.faults.randomEnabled ? "ON" : "OFF"),

      "----------------------------------------",

      this.message,

      "",

      "F2 REPAIR     F3 REPAIR ALL",
      "F5 INJECT     F6 RANDOM MODE",
      "F9 REFRESH    ESC EXIT",
    );

    if (this.onRender) {
      this.onRender(lines.join("\n"));
    }
  }

  handleKey(key) {
    if (!this.active) {
      return;
    }

    const component = this.components[this.selected];

    switch (key) {
      case "↑":
        this.selected = Math.max(0, this.selected - 1);

        break;

      case "↓":
        this.selected = Math.min(this.components.length - 1, this.selected + 1);

        break;

      case "F2":
        this.faults.repair(component);

        this.message = component + " repaired.";

        break;

      case "F3":
        if (confirm("Repair all components?")) {
          this.faults.repair("ALL");

          this.message = "All components repaired.";
        }

        break;

      case "F5":
        this.faults.inject(component);

        this.message = component + " fault injected.";

        break;

      case "F6":
        this.faults.setRandomMode(!this.faults.randomEnabled);

        this.message = "Random fault mode changed.";

        break;

      case "F9":
        this.message = "Status refreshed.";

        break;

      case "ESC":
        this.close();
        return;
    }

    this.render();
  }

  close() {
    this.active = false;

    if (this.onExit) {
      this.onExit();
    }
  }
}
