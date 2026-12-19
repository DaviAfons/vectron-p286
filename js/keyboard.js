class KeyboardController {
  constructor() {
    this.buffer = "";
    this.enabled = true;

    this.capsLock = false;
    this.shift = false;

    this.maxBuffer = 127;

    this.onInput = null;
    this.onEnter = null;
    this.onSpecialKey = null;
  }

  press(key) {
    if (!this.enabled) {
      return;
    }

    switch (key) {
      case "ENTER":
        if (this.onEnter) {
          this.onEnter(this.buffer);
        }

        this.buffer = "";
        break;

      case "BKSP":
        this.buffer = this.buffer.slice(0, -1);
        break;

      case "SPACE":
        this.addCharacter(" ");
        break;

      case "CAPS":
        this.capsLock = !this.capsLock;
        break;

      case "SHIFT":
        this.shift = !this.shift;
        break;

      case "ESC":
        this.buffer = "";
        break;

      case "↑":
      case "↓":
      case "←":
      case "→":
        if (this.onSpecialKey) {
          this.onSpecialKey(key);
        }

        break;

      default:
        if (key.length === 1) {
          if (this.capsLock !== this.shift) {
            key = key.toUpperCase();
          } else {
            key = key.toLowerCase();
          }

          this.addCharacter(key);
          this.shift = false;
        } else if (this.onSpecialKey) {
          this.onSpecialKey(key);
        }

        break;
    }

    this.update();
  }

  addCharacter(character) {
    if (!this.enabled) {
      return;
    }

    if (this.buffer.length < this.maxBuffer) {
      this.buffer += character;
    }
  }

  update() {
    if (this.onInput) {
      this.onInput(this.buffer);
    }
  }

  clear() {
    this.buffer = "";
    this.update();
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }
}
