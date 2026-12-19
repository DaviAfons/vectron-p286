class ApplicationManager {
  constructor(dos) {
    this.dos = dos;

    this.memory = dos.hardware.memory;

    this.active = null;
    this.stack = [];

    this.nextProcess = 1;

    this.onRender = null;
    this.onClose = null;

    this.requirements = {
      EDIT: 64,
      CALC: 16,
      FILEMAN: 48,
      DIAG: 32,
      TERM: 48,
    };
  }

  isActive() {
    return this.active !== null;
  }

  open(name, argument = "", nested = false) {
    name = name.toUpperCase();

    if (!Object.hasOwn(this.requirements, name)) {
      throw new Error("Application not found");
    }

    if (this.active && !nested) {
      throw new Error("Close current application first");
    }

    const processName = name + "#" + this.nextProcess++;

    const required = this.requirements[name];

    this.memory.allocate(processName, required);

    let application;

    try {
      switch (name) {
        case "EDIT":
          application = new VecEditor(
            this,
            this.dos,
            argument || "UNTITLED.TXT",
          );

          break;

        case "CALC":
          application = new VecCalculator(this);

          break;

        case "FILEMAN":
          application = new VecFileManager(this, this.dos);

          break;

        case "DIAG":
          application = new VecDiagnostics(this, this.dos);

          break;

        case "TERM":
          application = new VecTerminal(this, this.dos);

          break;
      }
    } catch (error) {
      this.memory.release(processName);

      throw error;
    }

    application.processName = processName;
    application.memorySize = required;

    if (nested && this.active) {
      this.stack.push(this.active);
    }

    this.active = application;

    this.render();
  }

  render() {
    if (this.active && this.onRender) {
      this.onRender(this.active.render());
    }
  }

  handleKey(key) {
    if (!this.active) {
      return;
    }

    this.active.handleKey(key);

    this.render();
  }

  close() {
    if (this.active) {
      this.memory.release(this.active.processName);
    }

    if (this.stack.length > 0) {
      this.active = this.stack.pop();

      if (this.active.refresh) {
        this.active.refresh();
      }

      this.render();

      return;
    }

    this.active = null;

    if (this.onClose) {
      this.onClose();
    }
  }

  reset() {
    if (this.active) {
      this.memory.release(this.active.processName);
    }

    this.stack.forEach((application) => {
      this.memory.release(application.processName);
    });

    this.active = null;
    this.stack = [];

    this.nextProcess = 1;

    if (this.active?.dispose) {
      this.active.dispose();
    }

    this.stack.forEach((application) => {
      if (application.dispose) {
        application.dispose();
      }
    });
  }
}

console.log("ApplicationManager loaded successfully.");
