import * as THREE from 'three';

export class Input {
    private readonly raycaster = new THREE.Raycaster();
    private readonly renderer: THREE.WebGLRenderer;
    private readonly camera: THREE.PerspectiveCamera;
    private readonly scene: THREE.Scene;
    private readonly targetCameraPoint = new THREE.Vector3();
    private upsetKitty = false;
    public cursorPos = new THREE.Vector2(20, 20);
    public scrollHero = 0.0;
    
    constructor(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, rootScene: THREE.Scene) {
        this.renderer = renderer;
        this.camera = camera;
        this.scene = rootScene;
        let updateMouseLocation = (e: MouseEvent | TouchEvent) => {
            if (!this.upsetKitty) {
                const kittyWarning = document.querySelector("#kitty-text-warning");
                kittyWarning!.innerHTML = "Scheiße, it is now upset!"
                this.upsetKitty = true;
            }
            if (e instanceof MouseEvent) {
                this.cursorPos.set((e.clientX / this.renderer.domElement.clientWidth) * 2 - 1, -(e.clientY / this.renderer.domElement.clientHeight) * 2 + 1);
            } else {
                let touch = e.changedTouches[0];
                this.cursorPos.set((touch.clientX / this.renderer.domElement.clientWidth) * 2 - 1, -(touch.clientY / this.renderer.domElement.clientHeight) * 2 + 1);
            }
        }
        let updateCameraDirection = () => {
            const point = this.mouseLocationWorld();
            if (!point) return;
            point.divideScalar(2);
            this.targetCameraPoint.set(point.x, point.y, point.z);
        }
        this.renderer.domElement.addEventListener("mousemove", updateMouseLocation, false);
        this.renderer.domElement.addEventListener("mousemove", updateCameraDirection, false);
        this.renderer.domElement.addEventListener("touchmove", updateMouseLocation);
        this.renderer.domElement.addEventListener("touchmove", updateCameraDirection);

        let updateScrollLocation = () => {
            this.scrollHero = Math.max(Math.min(window.scrollY / 1200, 1.0), 0);
        }
        window.addEventListener("scroll", updateScrollLocation, { passive: true });
    }

    public mouseLocationWorld(): THREE.Vector3 | null {
        this.raycaster.setFromCamera(this.cursorPos, this.camera);
        const intersects = this.raycaster.intersectObjects([this.scene.children[0].children[0]], false);
        if (intersects.length == 0) return null;
        return intersects[0].point;
    }

    public tick(timeDelta: number): void {
        this.raycaster.setFromCamera(new THREE.Vector2(), this.camera);
        const intersects = this.raycaster.intersectObjects([this.scene.children[0].children[0]], false);
        if (intersects.length == 0) return;
        const currentCameraPoint = intersects[0].point;
        const toMove = this.targetCameraPoint.clone().sub(currentCameraPoint).setComponent(1, 0);
        if (toMove.length() > 1) toMove.normalize();
        const newPoint = currentCameraPoint.add(toMove.multiplyScalar(timeDelta));
        this.camera.lookAt(newPoint);
    }
}