function installMaintenance(hardware, dos, bios, boot, faults) {
  hardware.faults = faults;

  // ==================================
  // FALHAS DE LEITURA E GRAVACAO
  // ==================================

  function protectDisk(fs, component) {
    const methods = ["getNode", "transaction", "tree"];

    methods.forEach((method) => {
      const original = fs[method].bind(fs);

      fs[method] = function (...args) {
        if (faults.hasFault(component)) {
          throw new Error(
            component +
              ": General failure reading drive " +
              (component === "HDD" ? "C:" : "A:"),
          );
        }

        return original(...args);
      };
    });
  }

  protectDisk(dos.hdd, "HDD");
  protectDisk(dos.floppy, "FDD");

  // ==================================
  // FALHA NO TECLADO
  // ==================================

  hardware.keyboardFailure = function (key) {
    if (!faults.hasFault("KEYBOARD")) {
      return false;
    }

    // Teclas de controle permanecem acessiveis.

    if (key.length !== 1 && key !== "SPACE") {
      return false;
    }

    return Math.random() < 0.25;
  };

  // ==================================
  // FALHAS DURANTE O POST
  // ==================================

  const originalBootStart = boot.start.bind(boot);

  boot.start = function () {
    if (faults.hasFault("CMOS")) {
      bios.config = { ...bios.defaults };

      bios.save();
    }

    if (faults.hasFault("RAM")) {
      this.cancel();

      hardware.state = "HALTED";

      hardware.setLED("hdd", false);

      this.render(
        [
          "VECTRON SYSTEM BIOS v1.04",
          "",
          "Memory Test: FAILED",
          "",
          "ERROR 201: MEMORY FAILURE",
          "",
          "SYSTEM HALTED",
          "",
          "Press SERVICE for maintenance.",
        ].join("\n"),
      );

      hardware.speaker.errorBeep();

      return;
    }

    originalBootStart();
  };

  // ==================================
  // FALHA NA INICIALIZACAO DO DOS
  // ==================================

  const originalSelectBootDrive = dos.selectBootDrive.bind(dos);

  dos.selectBootDrive = function () {
    const floppyReady = !faults.hasFault("FDD") && this.floppy.isBootable();

    const hddReady = !faults.hasFault("HDD") && !faults.hasFault("OS");

    const floppyFirst = bios.config.bootOrder.startsWith("A:");

    if (floppyFirst && floppyReady) {
      return "A:";
    }

    if (hddReady) {
      return "C:";
    }

    if (floppyReady) {
      return "A:";
    }

    return null;
  };

  const originalFinishBoot = hardware.finishBoot.bind(hardware);

  hardware.finishBoot = function () {
    if (this.state !== "BOOTING") {
      return;
    }

    if (dos.selectBootDrive() === null) {
      this.state = "HALTED";

      this.setLED("hdd", false);

      this.keyboard.disable();

      boot.render(
        [
          "VECTRON SYSTEM BIOS v1.04",
          "",
          "POST completed.",
          "",
          "Non-system disk or disk error",
          "",
          "No bootable device available.",
          "",
          "Press SERVICE for maintenance.",
          "Press RESET to restart.",
        ].join("\n"),
      );

      this.speaker.errorBeep();

      return;
    }

    originalFinishBoot();
  };
}
