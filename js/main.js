const notebook = document.querySelector(".notebook");

const keyboard = document.getElementById("keyboard");
const terminal = document.getElementById("terminal");
const screen = document.getElementById("screen");

const powerButton = document.getElementById("power-button");
const resetButton = document.getElementById("reset-button");
const acButton = document.getElementById("ac-button");
const serviceButton = document.getElementById("service-button");

const batteryLevel = document.getElementById("battery-level");

const insertButton = document.getElementById("insert-button");
const ejectButton = document.getElementById("eject-button");

const floppySlot = document.getElementById("floppy-slot");
const floppyImport = document.getElementById("floppy-import");

const controller = new KeyboardController();
const speaker = new PCSpeaker();

const hardware = new HardwareController(controller, speaker);

const bios = new VectronBIOS();

const boot = new BootController(hardware, bios, speaker);

const dos = new VecDOS(hardware, bios);
const serial = new SerialController();

const modem = new ModemController(hardware, serial);

const bbs = new VectronBBS(dos);

dos.serial = serial;
dos.modem = modem;
dos.bbs = bbs;
const apps = new ApplicationManager(dos);

const faults = new FaultController(hardware);

const service = new ServiceController(hardware, faults);

dos.apps = apps;

installMaintenance(hardware, dos, bios, boot, faults);

let terminalHistory = [];

let previousServiceState = null;

const keyboardLayout = [
  [
    "ESC",
    "F1",
    "F2",
    "F3",
    "F4",
    "F5",
    "F6",
    "F7",
    "F8",
    "F9",
    "F10",
    "INS",
    "DEL",
  ],

  ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "BKSP"],

  ["TAB", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],

  ["CAPS", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "ENTER"],

  ["SHIFT", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "SHIFT"],

  ["CTRL", "ALT", "SPACE", "ALT", "CTRL", "←", "↑", "↓", "→"],
];

const specialKeys = [
  "ESC",
  "TAB",
  "CAPS",
  "ENTER",
  "SHIFT",
  "CTRL",
  "ALT",
  "BKSP",
  "INS",
  "DEL",
];

const keyMap = {
  Enter: "ENTER",
  Backspace: "BKSP",
  Escape: "ESC",
  CapsLock: "CAPS",
  Tab: "TAB",
  Insert: "INS",
  Delete: "DEL",

  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",

  " ": "SPACE",
};

const shiftedSymbols = {
  "`": "~",
  1: "!",
  2: "@",
  3: "#",
  4: "$",
  5: "%",
  6: "^",
  7: "&",
  8: "*",
  9: "(",
  0: ")",
  "-": "_",
  "=": "+",
  "[": "{",
  "]": "}",
  "\\": "|",
  ";": ":",
  "'": '"',
  ",": "<",
  ".": ">",
  "/": "?",
};

// ==================================
// SERVICE MODE
// ==================================

function openService() {
  if (service.active) {
    return;
  }

  if (hardware.state === "OFF") {
    if (!hardware.battery.canPowerOn()) {
      return;
    }

    previousServiceState = "OFF";

    hardware.state = "SERVICE";

    hardware.setLED("power", true);
    hardware.updateBatteryLED();

    screen.classList.add("powered");
  } else {
    previousServiceState = hardware.state;

    boot.cancel();

    hardware.state = "SERVICE";

    hardware.setLED("hdd", false);
  }

  hardware.keyboard.disable();

  notebook.classList.remove("running");
  notebook.classList.add("system-input");

  screen.classList.add("app-mode");

  service.open();
}

service.onRender = function (text) {
  terminal.textContent = text;

  screen.scrollTop = 0;
};

service.onExit = function () {
  screen.classList.remove("app-mode");

  if (previousServiceState === "OFF") {
    hardware.shutdown();
  } else if (previousServiceState === "RUNNING") {
    hardware.state = "RUNNING";

    hardware.keyboard.enable();

    notebook.classList.add("running");
    notebook.classList.remove("system-input");

    if (apps.isActive()) {
      apps.render();
    } else {
      controller.clear();

      renderTerminal();
    }
  } else {
    hardware.reset();
  }

  previousServiceState = null;
};

dos.onService = function () {
  openService();
};

serviceButton.addEventListener("click", () => {
  if (service.active) {
    service.close();
  } else {
    openService();
  }
});

// ==================================
// SYSTEM INPUT
// ==================================

function handleSystemKey(key) {
  if (service.active) {
    service.handleKey(key);

    return true;
  }

  if (hardware.isBooting()) {
    if (key === "F2") {
      boot.cancel();

      hardware.enterSetup();

      bios.open();
    }

    return true;
  }

  if (bios.active) {
    bios.handleKey(key);

    return true;
  }

  return false;
}

function virtualAppKey(key) {
  if (key === "SHIFT") {
    controller.shift = !controller.shift;

    return;
  }

  if (key === "CAPS") {
    controller.capsLock = !controller.capsLock;

    return;
  }

  if (key.length === 1) {
    if (controller.shift && Object.hasOwn(shiftedSymbols, key)) {
      key = shiftedSymbols[key];
    } else if (/^[A-Z]$/.test(key)) {
      key =
        controller.capsLock !== controller.shift
          ? key.toUpperCase()
          : key.toLowerCase();
    }

    controller.shift = false;
  }

  apps.handleKey(key);
}

// ==================================
// VIRTUAL KEYBOARD
// ==================================

function createKeyboard() {
  keyboardLayout.forEach((row) => {
    const rowElement = document.createElement("div");

    rowElement.classList.add("key-row");

    row.forEach((key) => {
      const button = document.createElement("button");

      button.classList.add("key");

      button.textContent = key;
      button.dataset.key = key;

      if (specialKeys.includes(key)) {
        button.classList.add("special", "wide");
      }

      if (key === "SPACE") {
        button.classList.add("space");

        button.textContent = "";
      }

      button.addEventListener("click", () => {
        if (hardware.state === "OFF") {
          return;
        }

        if (handleSystemKey(key)) {
          animateKey(key);

          return;
        }

        if (!hardware.isRunning()) {
          return;
        }

        animateKey(key);

        if (hardware.keyboardFailure(key)) {
          return;
        }

        if (apps.isActive()) {
          virtualAppKey(key);
        } else if (controller.shift && Object.hasOwn(shiftedSymbols, key)) {
          controller.addCharacter(shiftedSymbols[key]);

          controller.shift = false;

          controller.update();
        } else {
          controller.press(key);
        }
      });

      rowElement.appendChild(button);
    });

    keyboard.appendChild(rowElement);
  });
}

function animateKey(key) {
  keyboard.querySelectorAll(".key").forEach((button) => {
    if (button.dataset.key === key) {
      button.classList.add("pressed");

      setTimeout(() => {
        button.classList.remove("pressed");
      }, 120);
    }
  });
}

// ==================================
// TERMINAL
// ==================================

function renderTerminal(buffer = "") {
  if (!hardware.isRunning() || apps.isActive() || service.active) {
    return;
  }

  terminal.textContent = "";

  const history = document.createElement("span");

  history.textContent = terminalHistory.length
    ? terminalHistory.join("\n") + "\n"
    : "";

  const input = document.createElement("span");

  input.textContent = dos.getPrompt() + buffer;

  const cursor = document.createElement("span");

  cursor.classList.add("cursor");

  terminal.appendChild(history);
  terminal.appendChild(input);
  terminal.appendChild(cursor);

  screen.scrollTop = screen.scrollHeight;
}

controller.onInput = function (buffer) {
  renderTerminal(buffer);
};

controller.onEnter = function (command) {
  dos.execute(command);
};

controller.onSpecialKey = function (key) {
  if (key === "↑") {
    controller.buffer = dos.previousCommand();
  }

  if (key === "↓") {
    controller.buffer = dos.nextCommand();
  }
};

// ==================================
// PHYSICAL KEYBOARD
// ==================================

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey) {
    return;
  }

  if (event.key === "Shift") {
    return;
  }

  const key = keyMap[event.key] || event.key.toUpperCase();

  if (/^F(11|12)$/.test(key)) {
    return;
  }

  if (handleSystemKey(key)) {
    event.preventDefault();

    animateKey(key);

    return;
  }

  if (!hardware.isRunning()) {
    return;
  }

  event.preventDefault();

  animateKey(key);

  if (hardware.keyboardFailure(key)) {
    return;
  }

  if (apps.isActive()) {
    apps.handleKey(keyMap[event.key] || event.key);

    return;
  }

  if (event.key.length === 1 && key !== "SPACE") {
    controller.addCharacter(event.key);

    controller.update();
  } else {
    controller.press(key);
  }
});

// ==================================
// HARDWARE EVENTS
// ==================================

hardware.onBoot = function () {
  apps.reset();

  service.active = false;

  screen.classList.add("powered");
  screen.classList.remove("app-mode");

  notebook.classList.remove("running");
  notebook.classList.add("system-input");

  terminal.textContent = "";

  boot.start();
};

hardware.onReady = function () {
  notebook.classList.add("running");
  notebook.classList.remove("system-input");

  dos.start();

  renderTerminal();
};

hardware.onShutdown = function () {
  boot.cancel();

  apps.reset();

  modem.powerOff();

  bbs.disconnect();

  service.active = false;

  previousServiceState = null;

  bios.active = false;
  bios.draft = null;

  screen.classList.remove("powered", "app-mode");

  notebook.classList.remove("running", "system-input");

  terminal.textContent = "";

  terminalHistory = [];
};

boot.onRender = function (text) {
  terminal.textContent = text;
};

boot.onComplete = function () {
  hardware.finishBoot();
};

bios.onRender = function (text) {
  terminal.textContent = text;
};

bios.onExit = function () {
  hardware.reset();
};

dos.onPrint = function (text) {
  terminalHistory.push(text);

  if (terminalHistory.length > 200) {
    terminalHistory = terminalHistory.slice(-200);
  }
};

dos.onClear = function () {
  terminalHistory = [];
};

// ==================================
// APPLICATION EVENTS
// ==================================

apps.onRender = function (text) {
  if (service.active) {
    return;
  }

  screen.classList.add("app-mode");

  terminal.textContent = text;

  const cursor = text.indexOf("█");

  if (apps.active instanceof VecEditor && cursor >= 0) {
    const line = text.slice(0, cursor).split("\n").length;

    screen.scrollTop = Math.max(0, (line - 8) * 18);
  } else {
    screen.scrollTop = 0;
  }
};

apps.onClose = function () {
  screen.classList.remove("app-mode");

  controller.clear();

  renderTerminal();
};

// ==================================
// PHYSICAL BUTTONS
// ==================================

powerButton.addEventListener("click", () => {
  hardware.power();
});

resetButton.addEventListener("click", () => {
  hardware.reset();
});

// ==================================
// FLOPPY DISK
// ==================================

dos.floppy.onChange = function () {
  floppySlot.classList.toggle(
    "inserted",

    dos.floppy.inserted,
  );

  if (apps.active instanceof VecFileManager) {
    apps.active.refresh();

    apps.render();
  }
};

insertButton.addEventListener("click", () => {
  try {
    dos.floppy.insert();

    hardware.floppyActivity();

    if (hardware.isRunning()) {
      dos.print("Disk inserted in drive A:");

      renderTerminal(controller.buffer);
    }
  } catch (error) {
    if (hardware.isRunning()) {
      dos.print(error.message);

      renderTerminal(controller.buffer);
    }
  }
});

ejectButton.addEventListener("click", () => {
  try {
    dos.ejectFloppy();

    if (hardware.isRunning()) {
      renderTerminal(controller.buffer);
    }
  } catch (error) {
    if (hardware.isRunning()) {
      dos.print(error.message);

      renderTerminal(controller.buffer);
    }
  }
});

floppyImport.addEventListener("change", async () => {
  const file = floppyImport.files[0];

  if (!file) {
    return;
  }

  try {
    await dos.floppy.importDisk(file);

    if (hardware.isRunning()) {
      hardware.floppyActivity();

      dos.print("Disk image imported.");
    }
  } catch (error) {
    if (hardware.isRunning()) {
      dos.print("Import error: " + error.message);
    }
  } finally {
    floppyImport.value = "";

    if (hardware.isRunning()) {
      renderTerminal(controller.buffer);
    }
  }
});

// ==================================
// BATTERY AND POWER
// ==================================

hardware.battery.onUpdate = function () {
  hardware.updateBatteryLED();

  batteryLevel.textContent = hardware.battery.getLevel() + "%";

  acButton.textContent = hardware.battery.connected ? "AC ON" : "AC OFF";

  acButton.classList.toggle(
    "connected",

    hardware.battery.connected,
  );

  batteryLevel.title = hardware.battery.getStatus();
};

hardware.battery.onWarning = function (message) {
  if (hardware.isRunning()) {
    dos.print("");

    dos.print(message);

    dos.print("");

    renderTerminal(controller.buffer);
  }
};

acButton.addEventListener("click", () => {
  hardware.battery.toggle();

  if (hardware.isRunning()) {
    dos.print(
      hardware.battery.connected
        ? "AC adapter connected."
        : "AC adapter disconnected.",
    );

    renderTerminal(controller.buffer);
  }
});

// ==================================
// FAULT MANAGEMENT
// ==================================

faults.onWarning = function (message) {
  if (hardware.state !== "OFF") {
    speaker.errorBeep();
  }

  if (hardware.isRunning()) {
    dos.print("");

    dos.print(message);

    dos.print("");

    renderTerminal(controller.buffer);
  }
};

faults.onUpdate = function () {
  serviceButton.classList.toggle(
    "fault-detected",

    faults.count() > 0,
  );
};

window.addEventListener("beforeunload", () => {
  hardware.battery.save();

  faults.save();
});

const modemPowerButton = document.getElementById("modem-power");

const modemLEDs = {
  PWR: document.getElementById("modem-pwr"),

  AA: document.getElementById("modem-aa"),

  CD: document.getElementById("modem-cd"),

  OH: document.getElementById("modem-oh"),

  RD: document.getElementById("modem-rd"),

  SD: document.getElementById("modem-sd"),
};

modem.onUpdate = function () {
  Object.entries(modem.leds).forEach(([name, active]) => {
    modemLEDs[name].classList.toggle(
      "active",

      active,
    );
  });

  modemPowerButton.classList.toggle(
    "active",

    modem.powered,
  );
};

modemPowerButton.addEventListener("click", () => {
  modem.toggle();

  if (apps.active instanceof VecTerminal) {
    apps.render();
  }
});

modem.update();

// ==================================
// INITIALIZATION
// ==================================

createKeyboard();

dos.floppy.update();

hardware.shutdown();

hardware.battery.start();

faults.start();

faults.update();

console.log("VECTRON P-286 v0.11.0 initialized.");
