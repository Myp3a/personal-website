import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WorldObject } from "./object";
import type { Input } from './input';
import catModelPath from '/static/CatModel.glb';
import catTexturePath from '/static/CatTexture.png';

const loader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

export class Cat extends WorldObject {
    private speeding = true;
    private jumping = true;
    private input: Input;
    private animationMixer!: THREE.AnimationMixer;
    private jumpAnimation!: THREE.AnimationClip;
    private runAnimation!: THREE.AnimationClip;
    private sitAnimation!: THREE.AnimationClip;

    constructor(input: Input) {
        super();
        this.input = input;
        let calcDistance = () => {
            const mouseLoc = this.input.mouseLocationWorld();
            if (mouseLoc === null) return null;
            const catLoc = this.rigidBody.translation();
            const direction = mouseLoc.sub(new THREE.Vector3(catLoc.x, catLoc.y, catLoc.z)).setComponent(1, 0);
            return direction;
        }
        let jump = () => {
            const runAction = this.animationMixer.clipAction(this.runAnimation);
            const jumpAction = this.animationMixer.clipAction(this.jumpAnimation);
            const sitAction = this.animationMixer.clipAction(this.sitAnimation);
            jumpAction.reset().setLoop(THREE.LoopOnce, 1);
            runAction.crossFadeTo(jumpAction, 0.25);
            jumpAction.play();
            let fadeBack = (e: { action: THREE.AnimationAction; }) => {
                if (e.action != jumpAction) return;
                if (!sitAction.enabled) {
                    runAction.enabled = true;
                    runAction.play();
                    jumpAction.crossFadeTo(runAction, 0.25);
                }
                this.animationMixer.removeEventListener("finished", fadeBack);
            }
            this.animationMixer.addEventListener("finished", fadeBack);
            setTimeout(() => {
                const jumpDirection = calcDistance()!.normalize().setComponent(1, 1).divideScalar(5);
                this.rigidBody.applyImpulse(jumpDirection, true)
            }, 1000);
        }
        let chase = (deltaTime: number) => {
            const distance = calcDistance();

            const runAction = this.animationMixer.clipAction(this.runAnimation);
            const sitAction = this.animationMixer.clipAction(this.sitAnimation);
            if (distance == null && !sitAction.enabled) {
                sitAction.reset();
                sitAction.enabled = true;
                runAction.crossFadeTo(sitAction, 0.25);
                sitAction.play();
            }
            if (distance != null && !runAction.enabled && !this.jumping) {
                runAction.reset();
                runAction.enabled = true;
                sitAction.crossFadeTo(runAction, 0.25);
                runAction.play();
            }
            if (distance == null) return;

            const direction = distance.clone().normalize();
            const up = new THREE.Vector3(0, 1, 0);
            const right = new THREE.Vector3().crossVectors(up, direction);
            const rotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, direction));
            this.setRotation(rotation);

            const linearVelocity = this.rigidBody.linvel();
            const velocityAlongDirection = new THREE.Vector3(linearVelocity.x, linearVelocity.y, linearVelocity.z).dot(direction);
            if (velocityAlongDirection > 3 && this.speeding) this.speeding = false;
            if (velocityAlongDirection < 2.5 && !this.speeding) this.speeding = true;
            if (this.speeding && !this.jumping) this.rigidBody.applyImpulse(direction.multiplyScalar(deltaTime), true);
            if (this.jumping && new THREE.Vector3(linearVelocity.x, linearVelocity.y, linearVelocity.z).length() > 0.5) {
                this.rigidBody.applyImpulse(new THREE.Vector3(linearVelocity.x, linearVelocity.y, linearVelocity.z).multiplyScalar(-deltaTime).divideScalar(10), true)
            }

            if (distance.length() < 0.5 && !this.jumping) {
                this.jumping = true;
                jump();
                setTimeout(() => this.jumping = false, 2000);
            }
        }
        this.frameCallbacks.push(chase);

        let updateAnimations = (deltaTime: number) => {
            this.animationMixer.update(deltaTime);
        }
        this.frameCallbacks.push(updateAnimations);
    }

    public static async init(engineInput: Input): Promise<Cat> {
        const model = await loader.loadAsync(catModelPath);
        const texture = await textureLoader.loadAsync(catTexturePath);
        texture.flipY = false;
        model.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                (obj as THREE.Mesh).material = new THREE.MeshStandardMaterial({map: texture});
            }
        })
        const obj = new Cat(engineInput);
        obj.scene = model.scene;
        obj.scene.castShadow = true;
        obj.scene.receiveShadow = true;
        obj.scene.scale.set(2, 2, 2);
        obj.addGridOverlay(2000);
        obj.initShadows();
        obj.animationMixer = new THREE.AnimationMixer(model.scene);
        obj.jumpAnimation = THREE.AnimationClip.findByName(model.animations, 'Arm_Cat|Attack_crouch_IP')!;
        obj.runAnimation = THREE.AnimationClip.findByName(model.animations, 'Arm_Cat|Run_F_IP')!;
        obj.sitAnimation = THREE.AnimationClip.findByName(model.animations, 'Arm_Cat|Sit_idle_1')!;
        const runAction = obj.animationMixer.clipAction(obj.runAnimation);
        const sitAction = obj.animationMixer.clipAction(obj.sitAnimation);
        sitAction.enabled = false;
        runAction.play();

        setTimeout(() => obj.jumping = false, 500);
        return obj;
    }

    public initPhysics(world: RAPIER.World): void {
        super.initPhysics(world);
        this.rigidBody.setEnabledRotations(false, true, false, true);
        this.collider.setRestitution(0);
        this.collider.setFriction(1);
    }
}