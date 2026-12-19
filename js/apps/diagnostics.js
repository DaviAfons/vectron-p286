class VecDiagnostics {
  constructor(manager, dos) {
    this.manager = manager;
    this.dos = dos;

    this.hardware = dos.hardware;
    this.bios = dos.bios;

    this.results = [];

    this.runTests();
  }

  runTests() {
    const specs = this.hardware.getSpecifications();

    const faults = this.hardware.faults;

    this.results = [
      "CPU: " + specs.processor,

      "Clock: " + specs.frequency + " MHz",

      "RAM: " + specs.ram + " KB",

      "BIOS: " + this.bios.version,

      "",
    ];

    Object.entries(faults.components).forEach(([name, failed]) => {
      this.results.push(name.padEnd(22, ".") + (failed ? " FAIL" : " OK"));
    });

    this.results.push(
      "",

      "FDD: " + (this.dos.floppy.inserted ? "DISK INSERTED" : "NO DISK"),

      "CPU TEMP: " + Math.round(faults.temperature) + " C",

      "RAM USED: " + this.hardware.memory.used() + " KB",

      "RAM FREE: " + this.hardware.memory.free() + " KB",

      "BATTERY: " + this.hardware.battery.getLevel() + "%",

      "AC: " + (this.hardware.battery.connected ? "CONNECTED" : "DISCONNECTED"),

      "",

      "FAULTS DETECTED: " + faults.count(),

      faults.count() === 0 ? "ALL SYSTEMS OPERATIONAL" : "MAINTENANCE REQUIRED",
    );

    this.hardware.diskActivity();

    if (this.dos.floppy.inserted) {
      this.hardware.floppyActivity();
    }
  }

  render() {
    return [
      "VEC-DIAG Version 1.1",
      "Vectron Computer Corporation",
      "========================================",
      "",
      ...this.results,
      "",
      "----------------------------------------",
      "F5 RETEST   F6 SPEAKER   ESC EXIT",
    ].join("\n");
  }

  handleKey(key) {
    switch (key) {
      case "F5":
        this.runTests();

        break;

      case "F6":
        this.hardware.speaker.beep(1000, 200);

        break;

      case "ESC":
        this.manager.close();

        break;
    }
  }
}
