class SerialController {
  constructor() {
    this.storageKey = "vectron_serial";

    this.ports = {
      COM1: {
        address: "03F8",
        irq: 4,
        baud: 2400,
        enabled: true,
      },

      COM2: {
        address: "02F8",
        irq: 3,
        baud: 2400,
        enabled: true,
      },
    };

    this.load();
  }

  load() {
    try {
      const saved = localStorage.getItem(this.storageKey);

      if (saved) {
        const data = JSON.parse(saved);

        Object.keys(this.ports).forEach((name) => {
          const baud = data[name]?.baud;

          if ([300, 1200, 2400].includes(baud)) {
            this.ports[name].baud = baud;
          }
        });
      }
    } catch (error) {
      console.error("Serial load error:", error);
    }
  }

  save() {
    localStorage.setItem(
      this.storageKey,

      JSON.stringify(this.ports),
    );
  }

  getPort(name) {
    name = name.toUpperCase();

    if (!Object.hasOwn(this.ports, name)) {
      throw new Error("Invalid serial port");
    }

    return this.ports[name];
  }

  configure(name, baud) {
    const port = this.getPort(name);

    baud = Number(baud);

    if (![300, 1200, 2400].includes(baud)) {
      throw new Error("Unsupported baud rate");
    }

    port.baud = baud;

    this.save();
  }

  list() {
    return Object.entries(this.ports);
  }
}
