import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { WorldObject } from "./object";
import wallTexturePath from '/static/WallTexture.jpg';

const textureLoader = new THREE.TextureLoader();

export class Wall extends WorldObject {
    private sideLen = 0;
    public static async init(sideLen: number): Promise<Wall> {
        const obj = new Wall();
        obj.sideLen = sideLen;
        const geometry = new THREE.BoxGeometry(sideLen, sideLen / 2, 0.01);
        const texture = await textureLoader.loadAsync(wallTexturePath);
        const material = new THREE.MeshStandardMaterial( { map: texture } );
        const cube = new THREE.Mesh(geometry, material);
        const group = new THREE.Group();
        group.add(cube);
        obj.scene = group;
        obj.addGridOverlay(2);
        obj.initShadows();
        return obj;
    }

    public initPhysics(world: RAPIER.World): void {
        this.world = world;
        this.rigidBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
        const colliderDesc = RAPIER.ColliderDesc.cuboid(this.sideLen / 2, this.sideLen / 4, 0.01);
        this.collider = this.world.createCollider(colliderDesc, this.rigidBody);
    }
}