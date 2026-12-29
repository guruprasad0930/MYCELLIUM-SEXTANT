import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

export class InputManager {
  constructor(canvas, viewport) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pointer = { x: VIRTUAL_WIDTH / 2, y: VIRTUAL_HEIGHT / 2, active: false };
    this.actionQueued = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
  }

  detach() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
  }

  handleKeyDown(event) {
    const code = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      event.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
      if (code === "Space" || code === "Enter") {
        this.actionQueued = true;
      }
    }
    this.keys.add(code);
  }

  handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  handlePointerMove(event) {
    const world = this.viewport.screenToWorld(event.clientX, event.clientY);
    this.pointer.x = world.x;
    this.pointer.y = world.y;
    this.pointer.active = true;
  }

  handlePointerDown(event) {
    this.handlePointerMove(event);
    this.actionQueued = true;
  }

  handleBlur() {
    this.keys.clear();
    this.justPressed.clear();
    this.actionQueued = false;
  }

  getMovementVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;

    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  isRunning() {
    return this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }

  consumeKeyPress(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  consumeAction() {
    if (this.actionQueued) {
      this.actionQueued = false;
      return true;
    }
    return false;
  }

  endFrame() {
    this.justPressed.clear();
  }
}
