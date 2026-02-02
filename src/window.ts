import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { WorldObject } from "./object";
import { GLTFLoader } from 'three/examples/jsm/Addons.js';
import windowModelPath from '/static/WindowModel.glb';

const loader = new GLTFLoader();

export class Window extends WorldObject {
    private uniforms = {
        uTime: { value: 0.0 },
    }

    public static async init(): Promise<Window> {
        const obj = new Window();
        const group = new THREE.Group();
        const model = await loader.loadAsync(windowModelPath);
        model.scene.scale.set(20, 5, 1);
        model.scene.position.set(-32, -7.5, 0.6);
        model.scene.castShadow = true;
        model.scene.receiveShadow = true;
        model.scene.traverse((obj) => {
            if (obj.name != "alm,ry001_window_glass_0") return;
            const mesh = obj as THREE.Mesh;
            mesh.material = new THREE.MeshBasicMaterial({ color: 0xf488f0 })
        })
        group.add(model.scene);
        const light = new THREE.SpotLight(0xf488f0, 100, 10, Math.PI / 4, 0.3);
        light.castShadow = true;
        light.shadow.mapSize.set(1024, 1024);
        light.translateY(2);
        group.add(light);
        group.rotateOnAxis(new THREE.Vector3(0, 1, 0), Math.PI / 2);
        group.translateZ(-5.0);
        obj.scene = group;
        obj.addGridOverlay(10);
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