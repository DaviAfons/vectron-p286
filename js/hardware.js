
class HardwareController {

    constructor(keyboard, speaker) {

        this.keyboard = keyboard;
        this.speaker = speaker;

        this.state = "OFF";

        this.bootTimer = null;
        this.diskTimer = null;
        this.floppyTimer = null;

        this.specifications = {

            manufacturer: "Vectron Computer Corporation",
            model: "P-286",
            year: 1989,
            processor: "Intel 80286",
            frequency: 12,
            ram: 1024,
            hardDisk: 20,
            floppyDisk: 1440

        };

        this.leds = {

            power: document.getElementById("led-power"),
            hdd: document.getElementById("led-hdd"),
            battery: document.getElementById("led-battery"),
            floppy: document.getElementById("led-floppy")

        };

        this.memory = new MemoryController();

        this.battery = new BatteryController(this);

        this.onBoot = null;
        this.onReady = null;
        this.onShutdown = null;

        this.keyboard.disable();

    }

    setLED(name, status) {

        const led = this.leds[name];

        if (led) {

            led.classList.toggle("active", status);

        }

    }

    updateBatteryLED() {

        const led = this.leds.battery;

        if (!led) {
            return;
        }

        led.classList.remove(
            "active",
            "battery-low",
            "battery-critical",
            "battery-charging"
        );

        if (
            this.state === "OFF" &&
            !this.battery.connected
        ) {
            return;
        }

        if (this.battery.connected) {

            led.classList.add("active");

            if (this.battery.level < 100) {

                led.classList.add("battery-charging");

            }

        } else if (this.battery.level <= 5) {

            led.classList.add("battery-critical");

        } else if (this.battery.level <= 20) {

            led.classList.add("battery-low");

        } else {

            led.classList.add("active");

        }

    }

    power() {

        if (this.state === "OFF") {

            this.start();

        } else {

            this.shutdown();

        }

    }

    start() {

        if (this.state !== "OFF") {
            return;
        }

        if (!this.battery.canPowerOn()) {

            this.speaker.errorBeep();

            return;

        }

        this.state = "BOOTING";

        this.memory.reset();

        this.keyboard.disable();
        this.keyboard.clear();

        this.setLED("power", true);
        this.setLED("hdd", true);

        this.updateBatteryLED();

        if (this.onBoot) {

            this.onBoot();

        }

    }

    finishBoot() {

        if (this.state !== "BOOTING") {
            return;
        }

        this.memory.start();

        this.state = "RUNNING";

        this.setLED("hdd", false);

        this.keyboard.enable();

        if (this.onReady) {

            this.onReady();

        }

    }

    enterSetup() {

        this.state = "SETUP";

        this.setLED("hdd", false);

        this.keyboard.disable();

    }

    shutdown() {

        clearTimeout(this.bootTimer);
        clearTimeout(this.diskTimer);
        clearTimeout(this.floppyTimer);

        this.bootTimer = null;
        this.diskTimer = null;
        this.floppyTimer = null;

        this.state = "OFF";

        this.memory.reset();

        this.keyboard.disable();
        this.keyboard.clear();

        this.setLED("power", false);
        this.setLED("hdd", false);
        this.setLED("floppy", false);

        this.updateBatteryLED();

        this.battery.save();

        if (this.onShutdown) {

            this.onShutdown();

        }

    }

    reset() {

        if (this.state === "OFF") {
            return;
        }

        this.shutdown();
        this.start();

    }

    diskActivity() {

        if (!this.isRunning()) {
            return;
        }

        clearTimeout(this.diskTimer);

        this.setLED("hdd", true);

        this.diskTimer = setTimeout(() => {

            this.setLED("hdd", false);

        }, 250);

    }

    floppyActivity() {

        if (this.state === "OFF") {
            return;
        }

        clearTimeout(this.floppyTimer);

        this.setLED("floppy", true);

        this.floppyTimer = setTimeout(() => {

            this.setLED("floppy", false);

        }, 350);

    }

    isRunning() {

        return this.state === "RUNNING";

    }

    isBooting() {

        return this.state === "BOOTING";

    }

    getSpecifications() {

        return this.specifications;

    }

}
