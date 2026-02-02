import { Engine } from "./engine";

const canvas = document.querySelector("#c")!;
const engine = await Engine.init(canvas as HTMLCanvasElement);
engine.run();
const loader = document.querySelector('.loader-bg');
(loader! as HTMLElement).classList.add('loadended');