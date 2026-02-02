import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { WorldObject } from "./object";
import { GLTFLoader } from 'three/examples/jsm/Addons.js';
import torchModelPath from '/static/TorchModel.glb';
import vertexShader from "/static/background.vert?raw";
import fragmentShader from "/static/fire.frag?raw";

const loader = new GLTFLoader();

export class Torch extends WorldObject {
    private uniforms = {
        uTime: { value: 0.0 },
    }

    public static async init(): Promise<Torch> {
        const obj = new Torch();
        const group = new THREE.Group();
        const model = await loader.loadAsync(torchModelPath);
        model.scene.scale.set(0.06, 0.06, 0.06);
        model.scene.castShadow = true;
        model.scene.receiveShadow = true;
        group.add(model.scene);
        const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.001);
        const material = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: obj.uniforms,
            transparent: true,
        })
        const plane = new THREE.Mesh(geometry, material);
        const light = new THREE.PointLight(0xFF8000, 100);
        light.castShadow = true;
        light.shadow.mapSize.set(1024, 1024);
        plane.add(light);
        plane.translateOnAxis(new THREE.Vector3(0, 1, 0), 2.2);
        plane.translateOnAxis(new THREE.Vector3(0, 0, 1), 0.15);
        group.add(plane);
        obj.scene = group;
        obj.addGridOverlay(1);
        obj.initShadows();
        return obj;
    }

    public tick(timeDelta: number): void {
        super.tick(timeDelta);
        this.uniforms.uTime.value += timeDelta;
    }

    public initPhysics(world: RAPIER.World): void {
        this.world = world;
        this.rigidBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
        this.generateCollider();
    }
}