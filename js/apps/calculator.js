
class VecCalculator {

    constructor(manager) {

        this.manager = manager;

        this.display = "0";
        this.firstValue = null;
        this.operator = null;
        this.newNumber = true;

        this.message = "Ready.";

    }

    render() {

        return [

            "VEC-CALC Version 1.0",
            "Copyright (C) 1989 Vectron Corp.",
            "========================================",
            "",
            "+--------------------------------------+",
            "|" + this.display.padStart(38) + "|",
            "+--------------------------------------+",
            "",
            "       7     8     9     /",
            "",
            "       4     5     6     *",
            "",
            "       1     2     3     -",
            "",
            "       0     .     =     +",
            "",
            "C CLEAR   % PERCENT   R SQRT",
            "",
            this.message,
            "",
            "ESC EXIT"

        ].join("\n");

    }

    clear() {

        this.display = "0";
        this.firstValue = null;
        this.operator = null;
        this.newNumber = true;
        this.message = "Ready.";

    }

    addNumber(number) {

        if (this.newNumber || this.display === "ERROR") {

            this.display = number;
            this.newNumber = false;

        } else if (this.display === "0") {

            this.display = number;

        } else if (this.display.length < 15) {

            this.display += number;

        }

    }

    decimal() {

        if (this.newNumber || this.display === "ERROR") {

            this.display = "0.";
            this.newNumber = false;

        } else if (!this.display.includes(".")) {

            this.display += ".";

        }

    }

    showResult(value) {

        if (!Number.isFinite(value)) {

            this.display = "ERROR";
            this.firstValue = null;
            this.operator = null;
            this.newNumber = true;

            return;

        }

        this.display = String(
            Number(value.toPrecision(12))
        );

        this.newNumber = true;

    }

    calculate() {

        if (
            this.firstValue === null ||
            this.operator === null ||
            this.newNumber
        ) {
            return;
        }

        const secondValue = Number(this.display);

        let result = 0;

        switch (this.operator) {

            case "+":

                result = this.firstValue + secondValue;
                break;

            case "-":

                result = this.firstValue - secondValue;
                break;

            case "*":

                result = this.firstValue * secondValue;
                break;

            case "/":

                if (secondValue === 0) {

                    this.showResult(NaN);
                    this.message = "Division by zero.";
                    return;

                }

                result = this.firstValue / secondValue;
                break;

        }

        this.showResult(result);

        this.firstValue = null;
        this.operator = null;

    }

    selectOperator(operator) {

        if (this.firstValue !== null && !this.newNumber) {

            this.calculate();

        }

        if (this.display === "ERROR") {
            return;
        }

        this.firstValue = Number(this.display);
        this.operator = operator;
        this.newNumber = true;

        this.message = "Operator: " + operator;

    }

    handleKey(key) {

        if (/^[0-9]$/.test(key)) {

            this.addNumber(key);
            return;

        }

        switch (key.toUpperCase()) {

            case ".":

                this.decimal();
                break;

            case "+":
            case "-":
            case "*":
            case "/":

                this.selectOperator(key);
                break;

            case "=":
            case "ENTER":

                this.calculate();
                break;

            case "%":

                this.showResult(Number(this.display) / 100);
                break;

            case "R":

                this.showResult(
                    Math.sqrt(Number(this.display))
                );

                break;

            case "C":
            case "DEL":

                this.clear();
                break;

            case "BKSP":

                if (!this.newNumber) {

                    this.display =
                        this.display.slice(0, -1) || "0";

                }

                break;

            case "ESC":

                this.manager.close();
                break;

        }

    }

}
