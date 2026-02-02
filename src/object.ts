import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import vert from "/static/grid.vert?raw";
import frag from "/static/grid.frag?raw";

const loader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

export class WorldObject {
    protected world!: RAPIER.World;
    protected rigidBody!: RAPIER.RigidBody;
    protected collider!: RAPIER.Collider;
    public scene!: THREE.Group;
    public frameCallbacks: Array<Function> = [];

    public generateCollider(exact: boolean = false): void {
        if (this.collider != undefined) this.world.removeCollider(this.collider, false);
        this.scene.updateWorldMatrix(true, true);

        const vertices: number[] = [];
        const indices: number[] = [];
        let vertexOffset = 0;

        const tmp = new THREE.Vector3();
        this.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            const geometry = mesh.geometry as THREE.BufferGeometry;
            const posAttr = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
            if (!posAttr) return;

            for (let i = 0; i < posAttr.count; i++) {
                tmp.fromBufferAttribute(posAttr, i);
                tmp.applyMatrix4(mesh.matrixWorld);
                vertices.push(tmp.x, tmp.y, tmp.z);
            }

            const indAttr = geometry.getIndex();
            if (indAttr) {
                for (let i = 0; i < indAttr.count; i++) {
                    indices.push(vertexOffset + indAttr.getX(i));
                }
            } else {
                for (let i = 0; i < posAttr.count; i++) {
                    indices.push(vertexOffset + i);
                }
            }
            vertexOffset += posAttr.count;
        })
        if (exact) {
            const colliderDesc = RAPIER.ColliderDesc.trimesh(new Float32Array(vertices), new Uint32Array(indices))!.setFriction(0.7).setRestitution(0.7);
            this.collider = this.world.createCollider(colliderDesc, this.rigidBody);
        } else {
            const colliderDesc = RAPIER.ColliderDesc.convexHull(new Float32Array(vertices))!.setFriction(0.7).setRestitution(0.7);
            this.collider = this.world.createCollider(colliderDesc, this.rigidBody);
        }
        
    }

    public initPhysics(world: RAPIER.World): void {
        this.world = world;
        this.rigidBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic());
        this.generateCollider();
    }

    public tick(timeDelta: number): void {
        this.frameCallbacks.forEach(cb => cb(timeDelta));
        const colliderTranslation = this.collider.translation();
        const colliderRotation = this.collider.rotation();
        this.scene.position.set(colliderTranslation.x, colliderTranslation.y, colliderTranslation.z);
        this.scene.rotation.setFromQuaternion(new THREE.Quaternion(colliderRotation.x, colliderRotation.y, colliderRotation.z, colliderRotation.w));
    }

    public setPosition(pos: RAPIER.Vector3): void {
        this.rigidBody.setTranslation(pos, true);
    }

    public setRotation(quat: RAPIER.Quaternion) {
        this.rigidBody.setRotation(quat, true);
    }

    public setScale(scale: RAPIER.Vector3): void {
        this.scene.scale.set(scale.x, scale.y, scale.z);
        this.generateCollider();
    }

    public addGridOverlay(scale: number) {
        this.scene.traverse((obj) => {
            const skinnedMesh = obj as THREE.SkinnedMesh;
            if (skinnedMesh.isSkinnedMesh) {
                const material = new THREE.ShaderMaterial({
                    vertexShader: vert,
                    fragmentShader: frag,
                    transparent: true,
                    depthTest: true,
                    depthWrite: false,
                    uniforms: {
                        uGridScale:  { value: scale },
                        uLineWidth:  { value: 0.0005 },
                        uWireAmount: { value: 0.0 },
                        uLineColor:  { value: new THREE.Color(0x00ffff) },
                    },
                    blending: THREE.NormalBlending,
                });
                if (skinnedMesh.name == "overlay") return;
                const overlayMesh = new THREE.SkinnedMesh(skinnedMesh.geometry, material);
                overlayMesh.name = "overlay";
                overlayMesh.bind(skinnedMesh.skeleton, skinnedMesh.bindMatrix);
                skinnedMesh.parent!.add(overlayMesh);
                overlayMesh.position.copy(skinnedMesh.position);
                overlayMesh.quaternion.copy(skinnedMesh.quaternion);
                overlayMesh.scale.copy(skinnedMesh.scale);
                overlayMesh.renderOrder = (skinnedMesh.renderOrder ?? 0) + 1;
            } else {
                const mesh = obj as THREE.Mesh;
                if (!mesh.isMesh) return;
                if (mesh.name == "overlay") return;
                const material = new THREE.ShaderMaterial({
                    vertexShader: vert,
                    fragmentShader: frag,
                    transparent: true,
                    depthTest: true,
                    depthWrite: false,
                    uniforms: {
                        uGridScale:  { value: scale },
                        uLineWidth:  { value: 0.0005 },
                        uWireAmount: { value: 0.0 },
                        uLineColor:  { value: new THREE.Color(0x00ffff) },
                    },
                    blending: THREE.NormalBlending,
                });
                const overlayMesh = new THREE.Mesh(mesh.geometry, material);
                overlayMesh.name = "overlay";
                mesh.parent!.add(overlayMesh);
                overlayMesh.position.copy(mesh.position);
                overlayMesh.quaternion.copy(mesh.quaternion);
                overlayMesh.scale.copy(mesh.scale);
                overlayMesh.renderOrder = (mesh.renderOrder ?? 0) + 1;
            }
        });
    }

    public initShadows() {
        this.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        })
    }
}

export class Model extends WorldObject {
    public static async init(path: string): Promise<Model> {
        const model = await loader.loadAsync(path);
        const obj = new Model();
        obj.scene = model.scene;
        return obj;
    }

    public async loadTexture(path: string): Promise<void> {
        const texture = await textureLoader.loadAsync(path);
        texture.flipY = false;
        this.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                (obj as THREE.Mesh).material = new THREE.MeshStandardMaterial({map: texture});
            }
        })
    }
}
