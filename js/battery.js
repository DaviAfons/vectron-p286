
class BatteryController {

    constructor(hardware) {

        this.hardware = hardware;

        this.storageKey = "vectron_battery";

        this.capacity = 100;
        this.level = 100;

        this.connected = true;

        this.autonomy = 120;
        this.chargeTime = 180;

        this.cycles = 0;

        this.lowWarning = false;
        this.criticalWarning = false;

        this.timer = null;

        this.onUpdate = null;
        this.onWarning = null;

        this.load();

    }

    load() {

        try {

            const saved = localStorage.getItem(
                this.storageKey
            );

            if (saved) {

                const data = JSON.parse(saved);

                if (Number.isFinite(data.level)) {

                    this.level = Math.max(
                        0,
                        Math.min(100, data.level)
                    );

                }

                this.connected =
                    data.connected !== false;

                this.cycles =
                    Number.isFinite(data.cycles)
                        ? Math.max(0, data.cycles)
                        : 0;

            }

        } catch (error) {

            console.error("Battery load error:", error);

        }

    }

    save() {

        try {

            localStorage.setItem(

                this.storageKey,

                JSON.stringify({

                    level: this.level,
                    connected: this.connected,
                    cycles: this.cycles

                })

            );

        } catch (error) {

            console.error("Battery save error:", error);

        }

    }

    start() {

        if (this.timer !== null) {
            return;
        }

        this.timer = setInterval(() => {

            this.tick();

        }, 1000);

        this.update();

    }

    stop() {

        clearInterval(this.timer);

        this.timer = null;

        this.save();

    }

    tick() {

        const oldLevel = this.level;

        if (this.connected) {

            this.level += 100 / this.chargeTime;

        } else if (this.hardware.state !== "OFF") {

            const consumption = 100 / this.autonomy;

            this.level -= consumption;

            this.cycles +=
                Math.min(oldLevel, consumption) / 100;

        }

        this.level = Math.max(
            0,
            Math.min(100, this.level)
        );

        if (this.level > 20) {

            this.lowWarning = false;
            this.criticalWarning = false;

        }

        if (
            !this.connected &&
            this.hardware.state !== "OFF"
        ) {

            this.checkWarnings();

        }

        if (oldLevel !== this.level) {

            this.save();

        }

        this.update();

    }

    checkWarnings() {

        if (
            this.level <= 20 &&
            !this.lowWarning
        ) {

            this.lowWarning = true;

            this.warning(
                "WARNING: Battery level low."
            );

        }

        if (
            this.level <= 5 &&
            !this.criticalWarning
        ) {

            this.criticalWarning = true;

            this.warning(
                "CRITICAL: Connect AC adapter."
            );

        }

        if (this.level <= 0) {

            this.hardware.shutdown();

        }

    }

    warning(message) {

        this.hardware.speaker.errorBeep();

        if (this.onWarning) {

            this.onWarning(message);

        }

    }

    connect() {

        this.connected = true;

        this.save();
        this.update();

    }

    disconnect() {

        this.connected = false;

        this.save();

        if (this.hardware.state !== "OFF") {

            this.checkWarnings();

        }

        this.update();

    }

    toggle() {

        if (this.connected) {

            this.disconnect();

        } else {

            this.connect();

        }

    }

    canPowerOn() {

        return this.connected || this.level > 0;

    }

    getLevel() {

        return Math.ceil(this.level);

    }

    remainingMinutes() {

        return Math.floor(

            this.level / 100 * this.autonomy

        );

    }

    getStatus() {

        if (this.connected) {

            return this.level >= 100
                ? "FULL"
                : "CHARGING";

        }

        if (this.level <= 0) {
            return "EMPTY";
        }

        if (this.level <= 5) {
            return "CRITICAL";
        }

        if (this.level <= 20) {
            return "LOW";
        }

        return "DISCHARGING";

    }

    update() {

        if (this.onUpdate) {

            this.onUpdate();

        }

    }

}
