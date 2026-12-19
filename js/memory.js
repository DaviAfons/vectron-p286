
class MemoryController {

    constructor() {

        this.total = 1024;
        this.conventional = 640;
        this.extended = 384;

        this.allocations = new Map();

    }

    allocate(name, size) {

        if (!Number.isInteger(size) || size <= 0) {
            throw new Error("Invalid memory size");
        }

        if (this.allocations.has(name)) {
            throw new Error("Memory already allocated");
        }

        if (size > this.free()) {
            throw new Error("Insufficient memory");
        }

        this.allocations.set(name, size);

    }

    release(name) {

        this.allocations.delete(name);

    }

    used() {

        let total = 0;

        this.allocations.forEach(size => {
            total += size;
        });

        return total;

    }

    free() {

        return this.conventional - this.used();

    }

    list() {

        return Array.from(
            this.allocations.entries()
        );

    }

    start() {

        this.reset();

        this.allocate("VEC-DOS", 128);

    }

    reset() {

        this.allocations.clear();

    }

    getInformation() {

        return {

            total: this.total,
            conventional: this.conventional,
            extended: this.extended,
            used: this.used(),
            free: this.free()

        };

    }

}
