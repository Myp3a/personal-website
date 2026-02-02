import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';
import { Model, WorldObject } from './object';
import { Ground } from './ground';
import { Input } from './input';
import { Background } from './background';
import { Cat } from './cat';
import { Wall } from './wall';
import { Torch } from './torch';
import { Window } from './window';
import { Flask, FLASKCOLOR } from './flask';
import crateModelPath from '/static/CrateModel.glb';
import broomModelPath from '/static/BroomModel.glb';
import tableModelPath from '/static/TableModel.glb';
import tableTexturePath from '/static/TableTexture.png';
import bookModelPath from '/static/BookModel.glb';
import bookTexturePath from '/static/BookTexture.png';
import mortarModelPath from '/static/MortarModel.glb';
import mortarTexturePath from '/static/MortarTexture.png';
import flaskModelPath from '/static/FlaskModel.glb';

export class Engine {
    private readonly scene = new THREE.Scene();
    private camera!: THREE.PerspectiveCamera;
    private renderer!: THREE.WebGLRenderer;
    private readonly clock = new THREE.Clock();
    private rapierWorld!: RAPIER.World;
    private ground!: Ground;
    private background!: Background;
    private cat!: Cat;
    private walls: Array<Wall> = [];
    private torches: Array<Torch> = [];
    private objects: Array<WorldObject> = [];
    private rapierDebugMesh = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true }));
    private lastFpsSet = 0.0;
    private renderedFrames = 0;
    public rapierDebug = false;
    public input!: Input;

    public static async init(canvas: HTMLCanvasElement) {
        await RAPIER.init();
        const obj = new Engine();
        obj.renderer = new THREE.WebGLRenderer({canvas: canvas});
        obj.renderer.setSize(window.innerWidth, window.innerHeight);
        obj.renderer.shadowMap.enabled = true;
        obj.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        obj.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight);
        obj.input = new Input(obj.renderer, obj.camera, obj.scene);
        obj.camera.position.x = 5
        obj.camera.position.y = 5
        obj.camera.position.z = 5
        obj.camera.updateProjectionMatrix();
        obj.camera.lookAt(new THREE.Vector3(0, 0, 0));
        obj.camera.layers.enable(1);
        obj.rapierWorld = new RAPIER.World({ x: 0.0, y: -1.5, z: 0.0 });
        obj.ground = await Ground.init(10);
        obj.ground.initPhysics(obj.rapierWorld);
        obj.ground.setPosition({ x: 0, y: 0.1 / -2, z: 0});
        obj.scene.add(obj.ground.scene);
        const wallCoords = [
            { position: { x: 0, y: 2.5, z: -5 }, rotation: { x: 0, y: 0, z: 0 }, transparent: false },
            { position: { x: -5, y: 2.5, z: 0 }, rotation: { x: 0, y: 1, z: 0 }, transparent: false },
            { position: { x: 0, y: 2.5, z: 5 }, rotation: { x: 0, y: 0, z: 0 }, transparent: true },
            { position: { x: 5, y: 2.5, z: 0 }, rotation: { x: 0, y: 1, z: 0 }, transparent: true },
        ]
        for (const wallData of wallCoords) {
            const wall = await Wall.init(10);
            wall.initPhysics(obj.rapierWorld);
            wall.setPosition(wallData.position);
            wall.setRotation({ x: 0, y: 1, z: 0, w: wallData.rotation.y });
            if (wallData.position.x != 0) {
                const material = (wall.scene.children[0] as THREE.Mesh).material;
                if (material instanceof THREE.MeshBasicMaterial) {
                    material.map!.wrapS = THREE.RepeatWrapping;
                    material.map!.repeat.x = -1;
                }
            }
            if (!wallData.transparent) {
                obj.scene.add(wall.scene);
            }
            obj.walls.push(wall);
        }
        const torchCoords = [
            { position: { x: 2, y: 1.25, z: -4.70 }, rotation: { x: 0, y: 0, z: 0 }},
            { position: { x: -2, y: 1.25, z: -4.70 }, rotation: { x: 0, y: 0, z: 0 }},
        ]
        for (const torchData of torchCoords) {
            const torch = await Torch.init();
            torch.initPhysics(obj.rapierWorld);
            torch.setPosition(torchData.position);
            obj.scene.add(torch.scene);
            obj.torches.push(torch);
        }
        const wallWindow = await Window.init();
        obj.scene.add(wallWindow.scene);
        await obj.initInteractiveObjects();
        obj.background = await Background.init(70);
        obj.scene.add(obj.background.scene);
        obj.cat = await Cat.init(obj.input);
        obj.addObject(obj.cat);
        obj.cat.setPosition({x: 0, y: 1, z: 0});
        obj.scene.add(obj.rapierDebugMesh);
        return obj;
    }

    private async initInteractiveObjects() {
        const crate1 = await Model.init(crateModelPath);
        crate1.initShadows();
        crate1.addGridOverlay(10);
        this.addObject(crate1);
        crate1.setPosition({x: -3.7, y: 0.15, z: -3});
        crate1.setRotation({x: 0, y: 1, z: 0, w: -0.15});
        const crate2 = await Model.init(crateModelPath);
        crate2.initShadows();
        crate2.addGridOverlay(10);
        this.addObject(crate2);
        crate2.setPosition({x: -3.4, y: 0.15, z: -3.7});
        crate2.setRotation({x: 0, y: 1, z: 0, w: -0.35});
        const crate3 = await Model.init(crateModelPath);
        crate3.initShadows();
        crate3.addGridOverlay(10);
        this.addObject(crate3);
        crate3.setPosition({x: -3.6, y: 0.9, z: -3.1});
        crate3.setRotation({x: 0, y: 1, z: 0, w: -0.65});
        const broom = await Model.init(broomModelPath);
        broom.initShadows();
        broom.addGridOverlay(10);
        this.addObject(broom);
        broom.setScale({x: 70, y: 70, z: 70});
        broom.setPosition({x: -4.2, y: 1.6, z: 4.2});
        const table = await Model.init(tableModelPath);
        await table.loadTexture(tableTexturePath);
        table.initShadows();
        table.addGridOverlay(2);
        this.addObject(table);
        table.setScale({x: 0.25, y: 0.3, z: 0.25});
        table.generateCollider(true);
        table.setPosition({x: 0.0, y: 1.75, z: -3.95});
        const book = await Model.init(bookModelPath);
        await book.loadTexture(bookTexturePath);
        book.initShadows();
        book.addGridOverlay(2);
        this.addObject(book);
        book.setScale({x: 0.25, y: 0.3, z: 0.25});
        book.setPosition({x: 0.0, y: 1.76, z: -3.95});
        const mortar = await Model.init(mortarModelPath);
        await mortar.loadTexture(mortarTexturePath);
        mortar.initShadows();
        mortar.addGridOverlay(2);
        this.addObject(mortar);
        mortar.setScale({x: 0.25, y: 0.3, z: 0.25});
        mortar.setPosition({x: 0.0, y: 1.76, z: -3.95});
        const flask1 = await Flask.init(flaskModelPath);
        await flask1.loadFlask(FLASKCOLOR.Violet);
        flask1.initShadows();
        flask1.addGridOverlay(2);
        this.addObject(flask1);
        flask1.setScale({x: 0.4, y: 0.4, z: 0.4});
        flask1.setPosition({x: 0.4, y: 1.8, z: -3.95});
        const flask2 = await Flask.init(flaskModelPath);
        await flask2.loadFlask(FLASKCOLOR.Red);
        flask2.initShadows();
        flask2.addGridOverlay(2);
        this.addObject(flask2);
        flask2.setScale({x: 0.3, y: 0.3, z: 0.3});
        flask2.setPosition({x: 0.75, y: 1.8, z: -4.15});
        const flask3 = await Flask.init(flaskModelPath);
        await flask3.loadFlask(FLASKCOLOR.Green);
        flask3.initShadows();
        flask3.addGridOverlay(2);
        this.addObject(flask3);
        flask3.setScale({x: 0.3, y: 0.3, z: 0.3});
        flask3.setPosition({x: -1.00, y: 1.8, z: -4.45});
    }

    private tick() {
        const now = new Date().getTime();
        if (now - this.lastFpsSet > 1000) {
            const cpuSpan = document.querySelector("#cpu")!;
            cpuSpan.innerHTML = `${Math.round((Math.random() * 13))} %`
            const gpuSpan = document.querySelector("#gpu")!;
            gpuSpan.innerHTML = `${Math.round((Math.random() * 20))} %`
            const fpsSpan = document.querySelector("#fps")!;
            fpsSpan.innerHTML = `${this.renderedFrames} FPS`
            this.renderedFrames = 0;
            this.lastFpsSet = now;
        }
        const canvas = this.renderer.domElement;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const needResize = canvas.width !== width || canvas.height !== height;
        if (needResize) {
            this.renderer.setSize(width, height, true);
            this.camera.aspect = canvas.clientWidth / canvas.clientHeight;
            this.camera.updateProjectionMatrix();
        }

        this.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh || mesh.name != "overlay" || !(mesh.material instanceof THREE.ShaderMaterial)) return;
            mesh.material.uniforms.uWireAmount.value = Math.min(this.input.scrollHero * 1.2, 1.0);
        })
        const blurPx = 20 * Math.max(this.input.scrollHero - 0.80, 0) * 5;
        const dimAmt = 0.45 * Math.max(this.input.scrollHero - 0.80, 0) * 5;
        document.documentElement.style.setProperty("--bg-blur", `${blurPx.toFixed(2)}px`);
        document.documentElement.style.setProperty("--bg-dim", `${dimAmt.toFixed(2)}`);

        let timeDelta = this.clock.getDelta();
        if (timeDelta > 0.1) timeDelta = 0.1;
        this.input.tick(timeDelta);
        this.rapierWorld.step();
        this.walls.forEach((w) => w.tick(timeDelta));
        this.torches.forEach((t) => t.tick(timeDelta));
        this.background.tick(timeDelta);
        this.objects.forEach(obj => obj.tick(timeDelta));

        const { vertices, colors } = this.rapierWorld.debugRender();
        this.rapierDebugMesh.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        this.rapierDebugMesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));

        if (this.rapierDebug) {
            this.rapierDebugMesh.material.opacity = 1.0;
        } else {
            this.rapierDebugMesh.material.opacity = this.input.scrollHero;
        }
        this.renderer.render(this.scene, this.camera);
        this.renderedFrames++;
    }

    public run() {
        let tick = () => {
            this.tick();
        }
        this.renderer.setAnimationLoop(tick);
    }

    public async addObject(obj: WorldObject) {
        obj.initPhysics(this.rapierWorld);
        this.objects.push(obj);
        this.scene.add(obj.scene);
        return obj;
    }
}