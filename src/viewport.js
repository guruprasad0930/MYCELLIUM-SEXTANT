import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

export class ViewportScaler {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
    this.resize = this.resize.bind(this);
  }

  attach() {
    this.resize();
    window.addEventListener("resize", this.resize);
  }

  detach() {
    window.removeEventListener("resize", this.resize);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.floor(rect.width));
    const cssHeight = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(cssWidth * this.dpr);
    this.canvas.height = Math.floor(cssHeight * this.dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    const scaleX = cssWidth / VIRTUAL_WIDTH;
    const scaleY = cssHeight / VIRTUAL_HEIGHT;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (cssWidth - VIRTUAL_WIDTH * this.scale) * 0.5;
    this.offsetY = (cssHeight - VIRTUAL_HEIGHT * this.scale) * 0.5;
  }

  applyTransform() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.translate(this.offsetX, this.offsetY);
    this.ctx.scale(this.scale, this.scale);
  }

  resetTransform() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  get cssWidth() {
    return this.canvas.width / this.dpr;
  }

  get cssHeight() {
    return this.canvas.height / this.dpr;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: (localX - this.offsetX) / this.scale,
      y: (localY - this.offsetY) / this.scale,
    };
  }
}
