import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Model } from "./object";
import flaskVioletTexturePath from '/static/FlaskVioletTexture.png';
import flaskRedTexturePath from '/static/FlaskRedTexture.png';
import flaskBlueTexturePath from '/static/FlaskBlueTexture.png';
import flaskGreenTexturePath from '/static/FlaskGreenTexture.png';

const loader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

export const FLASKCOLOR = {
    Violet: { texturePath: flaskVioletTexturePath, emissive: 0xb108fe },
    Red: { texturePath: flaskRedTexturePath, emissive: 0xff1212 },
    Blue: { texturePath: flaskBlueTexturePath, emissive: 0x127dff },
    Green: { texturePath: flaskGreenTexturePath, emissive: 0x12ff39 },
}
export class Flask extends Model {
    public static async init(path: string): Promise<Flask> {
        const model = await loader.loadAsync(path);
        const obj = new Flask();
        obj.scene = model.scene;
        return obj;
    }
    public async loadFlask(flaskColor: {texturePath: string, emissive: number}): Promise<void> {
        const texture = await textureLoader.loadAsync(flaskColor.texturePath);
        texture.flipY = false;
        this.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                (obj as THREE.Mesh).material = new THREE.MeshStandardMaterial({
                    map: texture,
                    emissive: flaskColor.emissive,
                });
            }
        })
    }
}