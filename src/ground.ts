import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { WorldObject } from "./object";
import floorTexturePath from '/static/FloorTexture.jpg';

const textureLoader = new THREE.TextureLoader();

export class Ground extends WorldObject {
    private sideLen = 0;
    public static async init(sideLen: number): Promise<Ground> {
        const obj = new Ground();
        obj.sideLen = sideLen;
        const geometry = new THREE.BoxGeometry( sideLen, 0.1, sideLen );
        const texture = await textureLoader.loadAsync(floorTexturePath);
        const material = new THREE.MeshStandardMaterial( { map: texture } );
        const cube = new THREE.Mesh( geometry, material );
        const group = new THREE.Group();
        group.add(cube);
        obj.scene = group;
        obj.scene.children[0].userData.isGround = true;
        obj.addGridOverlay(2);
        obj.initShadows();
        return obj;
    }

    public initPhysics(world: RAPIER.World): void {
        this.world = world;
        this.rigidBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
        const colliderDesc = RAPIER.ColliderDesc.cuboid(this.sideLen / 2, 0.1, this.sideLen / 2);
        this.collider = this.world.createCollider(colliderDesc, this.rigidBody);
    }
}