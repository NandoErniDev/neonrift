import { WorldBase } from "./world.js";
import { Renderer } from "./renderer.js";

// Mix the renderer into the game class so World keeps one flat API.
for (const key of Object.getOwnPropertyNames(Renderer.prototype)) {
  if (key === "constructor") continue;
  Object.defineProperty(WorldBase.prototype, key, Object.getOwnPropertyDescriptor(Renderer.prototype, key));
}

export class World extends WorldBase {}
