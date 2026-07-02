"use client";

// Adapted from React Bits "CircularGallery" (ogl/WebGL). Modifications for embedding
// in a scrolling form:
//  - events are scoped to the CONTAINER via Pointer Events (no window-wide wheel/drag
//    hijack); touch-action:pan-y keeps vertical page scroll working.
//  - onActiveChange(index) fires when the centered card changes → drives selection.
//  - initialIndex centers a given card on mount (edit prefill).
//  - no text overlay: each card's art is self-labeled, and the selected name is
//    shown below the gallery by the parent.
import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from "ogl";
import { useEffect, useRef } from "react";
import "./CircularGallery.css";

export type GalleryItem = { image: string; text?: string };

// Aspect ratio (w/h) of the activity card art. The shader fits the texture with
// "cover", so locking the plane to the art's own ratio means the WHOLE card —
// including the bottom title banner — renders with no crop.
const CARD_RATIO = 1054 / 1492; // ≈ 0.706

function lerp(p1: number, p2: number, t: number) {
  return p1 + (p2 - p1) * t;
}

class Media {
  extra = 0;
  geometry: any; gl: any; image!: string; index!: number; length!: number; scene: any;
  screen: any; viewport: any; bend!: number; borderRadius!: number; program: any; plane: any;
  scale = 0; padding = 0; width = 0; widthTotal = 0; x = 0; speed = 0;
  isBefore = false; isAfter = false;
  constructor(o: any) {
    Object.assign(this, o);
    this.createShader(); this.createMesh(); this.onResize();
  }
  createShader() {
    const texture = new Texture(this.gl, { generateMipmaps: true });
    this.program = new Program(this.gl, {
      depthTest: false, depthWrite: false,
      vertex: `precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform float uSpeed; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z = (sin(p.x*4.0+uTime)*1.5 + cos(p.y*2.0+uTime)*1.5)*(0.1+uSpeed*0.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
      fragment: `precision highp float; uniform vec2 uImageSizes; uniform vec2 uPlaneSizes; uniform sampler2D tMap; uniform float uBorderRadius; uniform float uActive; varying vec2 vUv; float roundedBoxSDF(vec2 p, vec2 b, float r){ vec2 d = abs(p)-b; return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-r; } void main(){ vec2 ratio = vec2( min((uPlaneSizes.x/uPlaneSizes.y)/(uImageSizes.x/uImageSizes.y),1.0), min((uPlaneSizes.y/uPlaneSizes.x)/(uImageSizes.y/uImageSizes.x),1.0) ); vec2 uv = vec2( vUv.x*ratio.x+(1.0-ratio.x)*0.5, vUv.y*ratio.y+(1.0-ratio.y)*0.5 ); vec4 color = texture2D(tMap, uv); float d = roundedBoxSDF(vUv-0.5, vec2(0.5-uBorderRadius), uBorderRadius); float edgeSmooth = 0.002; float alpha = (1.0 - smoothstep(-edgeSmooth, edgeSmooth, d)) * color.a; vec3 rgb = color.rgb; float gray = dot(rgb, vec3(0.299,0.587,0.114)); rgb = mix(vec3(gray), rgb, mix(0.5, 1.0, uActive)); rgb *= mix(0.52, 1.0, uActive); gl_FragColor = vec4(rgb, alpha); }`,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: [0, 0] },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: this.borderRadius },
        uActive: { value: 1 },
      },
      transparent: true,
    });
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = this.image;
    img.onload = () => {
      texture.image = img;
      this.program.uniforms.uImageSizes.value = [img.naturalWidth, img.naturalHeight];
    };
  }
  createMesh() {
    this.plane = new Mesh(this.gl, { geometry: this.geometry, program: this.program });
    this.plane.setParent(this.scene);
  }
  update(scroll: any, direction: string) {
    this.plane.position.x = this.x - scroll.current - this.extra;
    const x = this.plane.position.x;
    // cards overlap now → keep the one nearest center drawn on top
    this.plane.renderOrder = -Math.abs(x);
    const H = this.viewport.width / 2;
    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const B_abs = Math.abs(this.bend);
      const R = (H * H + B_abs * B_abs) / (2 * B_abs);
      const effectiveX = Math.min(Math.abs(x), H);
      const arc = R - Math.sqrt(R * R - effectiveX * effectiveX);
      if (this.bend > 0) {
        this.plane.position.y = -arc;
        this.plane.rotation.z = -Math.sign(x) * Math.asin(effectiveX / R);
      } else {
        this.plane.position.y = arc;
        this.plane.rotation.z = Math.sign(x) * Math.asin(effectiveX / R);
      }
    }
    this.speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value += 0.04;
    this.program.uniforms.uSpeed.value = this.speed;
    // centered card is full-color; neighbours dim + desaturate
    this.program.uniforms.uActive.value = 1 - Math.min(Math.abs(x) / (this.plane.scale.x * 2.0), 1);
    const planeOffset = this.plane.scale.x / 2;
    const viewportOffset = this.viewport.width / 2;
    this.isBefore = this.plane.position.x + planeOffset < -viewportOffset;
    this.isAfter = this.plane.position.x - planeOffset > viewportOffset;
    if (direction === "right" && this.isBefore) {
      this.extra -= this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
    if (direction === "left" && this.isAfter) {
      this.extra += this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
  }
  onResize({ screen, viewport }: any = {}) {
    if (screen) this.screen = screen;
    if (viewport) this.viewport = viewport;
    this.scale = this.screen.height / 1500;
    // bigger card; width locked to the art's ratio so the full card renders
    this.plane.scale.y = (this.viewport.height * (1200 * this.scale)) / this.screen.height;
    this.plane.scale.x = this.plane.scale.y * CARD_RATIO;
    this.plane.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];
    this.padding = this.plane.scale.x * 0.1; // small gap scales with card width
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }
}

class App {
  container: HTMLElement; scrollSpeed: number; scroll: any; onActiveChange?: (i: number) => void;
  realLength: number; activeIndex = -1; initialIndex: number;
  renderer: any; gl: any; camera: any; scene: any; planeGeometry: any;
  medias: Media[] = []; mediasImages: any[] = []; screen: any; viewport: any;
  isDown = false; moved = false; start = 0; raf = 0;
  boundResize: any; boundPointerDown: any; boundPointerMove: any; boundPointerUp: any; boundKeyDown: any;
  constructor(container: HTMLElement, opts: any) {
    document.documentElement.classList.remove("no-js");
    this.container = container;
    this.scrollSpeed = opts.scrollSpeed ?? 2;
    this.scroll = { ease: opts.scrollEase ?? 0.05, current: 0, target: 0, last: 0, position: 0 };
    this.onActiveChange = opts.onActiveChange;
    this.initialIndex = opts.initialIndex ?? 0;
    this.realLength = (opts.items && opts.items.length) || 1;
    this.createRenderer();
    this.createCamera();
    this.scene = new Transform();
    this.onResize();
    this.planeGeometry = new Plane(this.gl, { heightSegments: 50, widthSegments: 100 });
    this.createMedias(opts);
    this.applyInitialIndex();
    this.update();
    this.addEventListeners();
  }
  createRenderer() {
    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2) });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.container.appendChild(this.gl.canvas);
  }
  createCamera() {
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
  }
  createMedias(opts: any) {
    const items: GalleryItem[] = opts.items;
    this.mediasImages = items.concat(items);
    this.medias = this.mediasImages.map((data, index) =>
      new Media({
        geometry: this.planeGeometry, gl: this.gl, image: data.image, index,
        length: this.mediasImages.length, scene: this.scene, screen: this.screen,
        viewport: this.viewport, bend: opts.bend, borderRadius: opts.borderRadius,
      })
    );
  }
  applyInitialIndex() {
    const w = this.medias[0]?.width || 0;
    if (w && this.initialIndex) {
      this.scroll.current = this.scroll.target = this.scroll.last = w * this.initialIndex;
    }
  }
  onPointerDown(e: PointerEvent) {
    this.isDown = true;
    this.moved = false;
    this.scroll.position = this.scroll.current;
    this.start = e.clientX;
  }
  onPointerMove(e: PointerEvent) {
    if (!this.isDown) return;
    if (Math.abs(e.clientX - this.start) > 6) this.moved = true;
    const distance = (this.start - e.clientX) * (this.scrollSpeed * 0.025);
    this.scroll.target = this.scroll.position + distance;
  }
  onPointerUp(e?: PointerEvent) {
    if (!this.isDown) return;
    this.isDown = false;
    // a tap (no drag) selects the tapped card by bringing it to center
    if (!this.moved && e && this.medias[0]) {
      const rect = this.container.getBoundingClientRect();
      const rel = e.clientX - rect.left - rect.width / 2;
      const cardPx = (this.medias[0].plane.scale.x / this.viewport.width) * rect.width || 1;
      const steps = Math.max(-3, Math.min(3, Math.round(rel / cardPx)));
      this.scroll.target = this.scroll.current + steps * this.medias[0].width;
    }
    this.onCheck();
  }
  onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowRight") { e.preventDefault(); this.scroll.target += this.scrollSpeed * 5; }
    else if (e.key === "ArrowLeft") { e.preventDefault(); this.scroll.target -= this.scrollSpeed * 5; }
    else return;
    this.onCheck();
  }
  onCheck() {
    const width = this.medias[0]?.width;
    if (!width) return;
    const itemIndex = Math.round(Math.abs(this.scroll.target) / width);
    const item = width * itemIndex;
    this.scroll.target = this.scroll.target < 0 ? -item : item;
  }
  emitActive() {
    const width = this.medias[0]?.width;
    if (!width) return;
    const raw = Math.round(this.scroll.current / width);
    const idx = ((raw % this.realLength) + this.realLength) % this.realLength;
    if (idx !== this.activeIndex) {
      this.activeIndex = idx;
      this.onActiveChange?.(idx);
    }
  }
  onResize() {
    this.screen = { width: this.container.clientWidth, height: this.container.clientHeight };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({ aspect: this.screen.width / this.screen.height });
    const fov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    const width = height * this.camera.aspect;
    this.viewport = { width, height };
    this.medias?.forEach((m) => m.onResize({ screen: this.screen, viewport: this.viewport }));
  }
  update() {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);
    const direction = this.scroll.current > this.scroll.last ? "right" : "left";
    this.medias?.forEach((m) => m.update(this.scroll, direction));
    this.emitActive();
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    this.raf = window.requestAnimationFrame(this.update.bind(this));
  }
  addEventListeners() {
    this.boundResize = this.onResize.bind(this);
    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundKeyDown = this.onKeyDown.bind(this);
    window.addEventListener("resize", this.boundResize);
    // pointer events scoped: down on container, move/up on window (only acts while isDown)
    this.container.addEventListener("pointerdown", this.boundPointerDown);
    window.addEventListener("pointermove", this.boundPointerMove);
    window.addEventListener("pointerup", this.boundPointerUp);
    this.container.addEventListener("keydown", this.boundKeyDown);
  }
  destroy() {
    window.cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.boundResize);
    this.container.removeEventListener("pointerdown", this.boundPointerDown);
    window.removeEventListener("pointermove", this.boundPointerMove);
    window.removeEventListener("pointerup", this.boundPointerUp);
    this.container.removeEventListener("keydown", this.boundKeyDown);
    if (this.renderer?.gl?.canvas?.parentNode) {
      this.renderer.gl.canvas.parentNode.removeChild(this.renderer.gl.canvas);
    }
  }
}

export default function CircularGallery({
  items,
  bend = 2.4,
  borderRadius = 0.06,
  scrollSpeed = 2,
  scrollEase = 0.05,
  initialIndex = 0,
  onActiveChange,
}: {
  items: GalleryItem[];
  bend?: number;
  borderRadius?: number;
  scrollSpeed?: number;
  scrollEase?: number;
  initialIndex?: number;
  onActiveChange?: (index: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // keep the latest callback without re-creating the WebGL app
  const activeRef = useRef(onActiveChange);
  activeRef.current = onActiveChange;

  useEffect(() => {
    if (!containerRef.current || !items?.length) return;
    const app = new App(containerRef.current, {
      items, bend, borderRadius, scrollSpeed, scrollEase, initialIndex,
      onActiveChange: (i: number) => activeRef.current?.(i),
    });
    return () => app.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, bend, borderRadius, scrollSpeed, scrollEase]);

  return (
    <div
      className="circular-gallery"
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="گالری فعالیت‌ها — برای جابه‌جایی بکشید یا از کلیدهای جهت‌دار استفاده کنید."
    />
  );
}
