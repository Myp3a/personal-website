import * as THREE from 'three';
import { WorldObject } from "./object";
import vertexShader from "/static/background.vert?raw";
import fragmentShader from "/static/background.frag?raw";


export class Background extends WorldObject {
    private uniforms = {
        uTime: { value: 0.0 },
        uAspect: { value: 1.0 },
        uTiling: { value: new THREE.Vector2(3, 3) },
        uLightColour: { value: new THREE.Color(0xf488f0) },
        uMidColour: { value: new THREE.Color(0xc14cc2) },
        uDarkColour: { value: new THREE.Color(0x964adb) },
    }

    public static async init(sideLen: number): Promise<Background> {
        const obj = new Background();
        const geometry = new THREE.BoxGeometry(sideLen, sideLen, 0.1);
        const material = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: obj.uniforms,
        })
        const cube = new THREE.Mesh(geometry, material);
        const group = new THREE.Group();
        group.layers.set(1);
        cube.layers.set(1);
        group.add(cube);
        group.translateOnAxis(new THREE.Vector3(-1, -1, -1), 5);
        group.rotation.set(-Math.PI / 5.1, Math.PI / 4, 0, 'YXZ');
        obj.scene = group;
        return obj;
    }

    public tick(timeDelta: number): void {
        this.uniforms.uTime.value += timeDelta;
    }
}