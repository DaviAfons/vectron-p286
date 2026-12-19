class FaultController {
  constructor(hardware) {
    this.hardware = hardware;

    this.storageKey = "vectron_faults";

    this.components = {
      CPU: false,
      RAM: false,
      CMOS: false,
      HDD: false,
      FDD: false,
      OS: false,
      KEYBOARD: false,
    };

    this.randomEnabled = false;

    this.temperature = 25;
    this.ambientTemperature = 25;

    this.uptime = 0;

    this.timer = null;

    this.events = [];

    this.onUpdate = null;
    this.onWarning = null;

    this.load();
  }

  load() {
    try {
      const saved = localStorage.getItem(this.storageKey);

      if (saved) {
        const data = JSON.parse(saved);

        Object.keys(this.components).forEach((name) => {
          this.components[name] = data.components?.[name] === true;
        });

        this.randomEnabled = data.randomEnabled === true;

        this.uptime = Number.isFinite(data.uptime)
          ? Math.max(0, data.uptime)
          : 0;

        this.events = Array.isArray(data.events) ? data.events.slice(-50) : [];
      }
    } catch (error) {
      console.error("Fault load error:", error);
    }
  }

  save() {
    try {
      localStorage.setItem(
        this.storageKey,

        JSON.stringify({
          components: this.components,
          randomEnabled: this.randomEnabled,
          uptime: this.uptime,
          events: this.events,
        }),
      );
    } catch (error) {
      console.error("Fault save error:", error);
    }
  }

  validComponent(name) {
    return Object.hasOwn(this.components, name);
  }

  hasFault(name) {
    return this.components[name] === true;
  }

  log(message) {
    this.events.push({
      time: new Date().toLocaleTimeString(),
      message: message,
    });

    if (this.events.length > 50) {
      this.events.shift();
    }

    this.save();
  }

  inject(name) {
    name = name.toUpperCase();

    if (!this.validComponent(name)) {
      throw new Error("Invalid component");
    }

    if (this.components[name]) {
      return;
    }

    this.components[name] = true;

    this.log(name + " fault detected.");

    this.warning("HARDWARE WARNING: " + name + " failure.");

    this.update();
  }

  repair(name) {
    name = name.toUpperCase();

    if (name === "ALL") {
      Object.keys(this.components).forEach((component) => {
        this.components[component] = false;
      });

      this.temperature = 25;

      this.log("All components repaired.");
    } else {
      if (!this.validComponent(name)) {
        throw new Error("Invalid component");
      }

      this.components[name] = false;

      if (name === "CPU") {
        this.temperature = 25;
      }

      this.log(name + " repaired.");
    }

    this.update();
  }

  count() {
    return Object.values(this.components).filter(Boolean).length;
  }

  setRandomMode(enabled) {
    this.randomEnabled = enabled;

    this.log("Random fault mode: " + (enabled ? "ON" : "OFF"));

    this.update();
  }

  randomFault() {
    const available = Object.keys(this.components).filter(
      (name) => !this.components[name],
    );

    if (available.length === 0) {
      return;
    }

    const index = Math.floor(Math.random() * available.length);

    this.inject(available[index]);
  }

  start() {
    if (this.timer !== null) {
      return;
    }

    this.timer = setInterval(() => {
      this.tick();
    }, 1000);
  }

  tick() {
    const powered = this.hardware.state !== "OFF";

    if (powered) {
      this.uptime++;

      const target = this.hasFault("CPU") ? 105 : 45;

      this.temperature += (target - this.temperature) * 0.05;

      if (
        this.randomEnabled &&
        this.hardware.isRunning() &&
        Math.random() < 0.002
      ) {
        this.randomFault();
      }

      if (this.temperature >= 90) {
        this.log("Emergency thermal shutdown.");

        this.warning("CRITICAL: CPU OVERHEATING");

        this.hardware.shutdown();
      }
    } else {
      this.temperature += (this.ambientTemperature - this.temperature) * 0.08;
    }

    this.save();
    this.update();
  }

  warning(message) {
    if (this.onWarning) {
      this.onWarning(message);
    }
  }

  update() {
    if (this.onUpdate) {
      this.onUpdate();
    }
  }
}
