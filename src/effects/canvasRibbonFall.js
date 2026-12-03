import texturePacks from '../builtin-textures.json' with {type:'json'};
const defaultRibbonUrls=texturePacks.confetti;
// effects/plugins/canvasRibbonFall.js

export function createCanvasRibbonFallEffect() {
	let runtime = null;
	let viewport = null;

	let canvas = null;
	let ctx = null;

	let particles = [];
	let images = [];
	const imageCache = new Map();

	function resolveImages(opts) {
		const sources = opts.images?.length ? opts.images : opts.image ? [opts.image] : opts.resource?.urls?.length ? opts.resource.urls : opts.resource === false ? [] : defaultRibbonUrls;
		return sources.map(source => {
			if (typeof source !== "string") return source;
			if (!imageCache.has(source)) { const image = new Image(); image.src = source; imageCache.set(source, image); }
			return imageCache.get(source);
		});
	}
	let paused = false;
	let isActive = false;
	let effectTime = 0;

	const defaultConfig = {
		count: 90, // 彩带数量

		duration: -1, // -1 持续播放，正数为播放时长，单位 ms

		minW: 32, // 彩带最小宽度
		maxW: 65, // 彩带最大宽度
		minH: 16, // 彩带最小高度
		maxH: 36, // 彩带最大高度

		speed: 1.25, // 整体下落速度
		minSpeed: 0.45, // 最远处最小速度
		maxSpeed: 1.65, // 最近处最大速度

		swing: 0.8, // 左右飘动强度
		swingSpeedMin: 0.6, // 最小左右摆动速度
		swingSpeedMax: 1.8, // 最大左右摆动速度

		rotationSpeedMin: -0.08, // 最小旋转速度
		rotationSpeedMax: 0.08, // 最大旋转速度

		// 近大远小
		minDepth: 0.25, // 最远深度
		maxDepth: 1, // 最近深度
		minScale: 0.45, // 最远缩放
		maxScale: 1.35, // 最近缩放

		// 虚化和清晰混合
		blurRatio: 0.42, // 有多少比例彩带开启虚化
		maxBlur: 2.8, // 最大虚化值
		blurByDepth: true, // 是否根据远近自动增加虚化，远处更虚

		opacity: 1, // 整体透明度
		minOpacity: 0.35, // 最远处最小透明度
		maxOpacity: 1, // 最近处最大透明度
		lifeFade: true,

		// 彩带颜色池
		colors: [
			"#ff4d6d",
			"#ffb703",
			"#ffd166",
			"#06d6a0",
			"#4cc9f0",
			"#4361ee",
			"#b5179e",
			"#f72585",
			"#ffffff",
		],

		// 是否绘制轻微高光，让彩带更有立体感
		highlight: true,

		// 是否绘制弯曲彩带
		curve: true,

		// 混合模式
		blendMode: "source-over",

		// 模式：fall 为默认飘落，burstFall 为先爆发再下落
		mode: "fall",
		originX: null,
		originY: null,
		burstSpeedMin: 4.2,
		burstSpeedMax: 8.5,
		burstAngleMin: 205,
		burstAngleMax: 335,
		gravity: 0.34,
		burstDamping: 0.985,
		burstStartRadius: 18,

		// DPR 限制，移动端性能优化
		dprLimit: 1.5,
	};

	let effectConfig = { ...defaultConfig };

	function rand(min, max) {
		return min + Math.random() * (max - min);
	}

	function randInt(min, max) {
		return Math.floor(rand(min, max + 1));
	}

	function clamp(value, min, max) {
		return Math.max(min, Math.min(max, value));
	}

	function lerp(a, b, t) {
		return a + (b - a) * t;
	}

	function pick(arr) {
		return arr[randInt(0, arr.length - 1)];
	}

	function getCurrentDpr(view) {
		const limit = effectConfig.dprLimit ?? 1.5;
		return Math.min(view?.dpr || 1, limit);
	}

	function setDrawTransform(view) {
		if (!ctx || !view) return;

		const dpr = getCurrentDpr(view);
		const sx = dpr * view.scale;
		const sy = dpr * view.scale;

		ctx.setTransform(sx, 0, 0, sy, view.offsetX * dpr, view.offsetY * dpr);
	}

	function applyCanvasView(view) {
		if (!canvas || !ctx || !view) return;

		const dpr = getCurrentDpr(view);

		canvas.style.width = view.sw + "px";
		canvas.style.height = view.sh + "px";
		canvas.width = Math.floor(view.sw * dpr);
		canvas.height = Math.floor(view.sh * dpr);

		setDrawTransform(view);
	}

	function clearScreen() {
		if (!ctx || !canvas) return;

		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);

		// 透明清除，不绘制任何背景色。
		ctx.clearRect(0, 0, canvas.width, canvas.height);

		ctx.restore();
	}

	function getViewSize() {
		const view = viewport?.view || runtime?.view || {};
		return {
			baseW: view.baseW || 375,
			baseH: view.baseH || 667,
		};
	}

	function getDepthValue() {
		return rand(effectConfig.minDepth ?? 0.25, effectConfig.maxDepth ?? 1);
	}

	function resetParticle(p, mode = "top") {
		const { baseW, baseH } = getViewSize();

		const depth = getDepthValue();
		const depth01 = clamp(
			(depth - (effectConfig.minDepth ?? 0.25)) /
				((effectConfig.maxDepth ?? 1) - (effectConfig.minDepth ?? 0.25) || 1),
			0,
			1
		);

		const scale = lerp(effectConfig.minScale ?? 0.45, effectConfig.maxScale ?? 1.35, depth01);

		const rawW = rand(effectConfig.minW ?? 5, effectConfig.maxW ?? 12);
		const rawH = rand(effectConfig.minH ?? 16, effectConfig.maxH ?? 36);

		p.depth = depth;
		p.depth01 = depth01;
		p.scale = scale;

		p.w = rawW * scale;
		p.h = rawH * scale;

		if (mode === "burst") {
			const originX = effectConfig.originX ?? baseW / 2;
			const originY = effectConfig.originY ?? baseH * 0.38;
			const angle = (Math.PI / 180) * rand(effectConfig.burstAngleMin ?? 205, effectConfig.burstAngleMax ?? 335);
			const speed = rand(effectConfig.burstSpeedMin ?? 4.2, effectConfig.burstSpeedMax ?? 8.5) * lerp(0.75, 1.18, depth01);
			const startRadius = rand(0, effectConfig.burstStartRadius ?? 18);

			p.x = originX + Math.cos(angle) * startRadius;
			p.y = originY + Math.sin(angle) * startRadius;
			p.baseX = p.x;
			p.baseY = p.y;
			p.vx = Math.cos(angle) * speed;
			p.vy = Math.sin(angle) * speed;
			p.mode = "burstFall";
		} else {
			p.x = rand(-baseW * 0.08, baseW * 1.08);

			if (mode === "random") {
				p.y = rand(-baseH, baseH);
			} else {
				p.y = rand(-baseH * 0.35, -p.h - 10);
			}

			p.baseX = p.x;
			p.baseY = p.y;

			const speedByDepth = lerp(effectConfig.minSpeed ?? 0.45, effectConfig.maxSpeed ?? 1.65, depth01);
			p.vy = speedByDepth * (effectConfig.speed ?? 1.25);
			p.vx = rand(-0.08, 0.08) * lerp(0.6, 1.4, depth01);
			p.mode = "fall";
		}


		p.swingPhase = rand(0, Math.PI * 2);
		p.swingSpeed = rand(effectConfig.swingSpeedMin ?? 0.6, effectConfig.swingSpeedMax ?? 1.8);
		p.swingAmp = rand(8, 32) * (effectConfig.swing ?? 0.8) * lerp(0.5, 1.25, depth01);

		p.rotation = rand(0, Math.PI * 2);
		p.rotationSpeed = rand(effectConfig.rotationSpeedMin ?? -0.08, effectConfig.rotationSpeedMax ?? 0.08);

		p.flipPhase = rand(0, Math.PI * 2);
		p.flipSpeed = rand(0.8, 2.2);

		p.color = pick(effectConfig.colors || defaultConfig.colors);
		p.image = images.length ? pick(images) : null;

		p.hasBlur = Math.random() < (effectConfig.blurRatio ?? 0.42);

		if (effectConfig.blurByDepth) {
			// 远处更虚，近处更清晰。
			p.blur = p.hasBlur ? lerp(effectConfig.maxBlur ?? 2.8, 0.2, depth01) : 0;
		} else {
			p.blur = p.hasBlur ? rand(0.6, effectConfig.maxBlur ?? 2.8) : 0;
		}

		p.opacity = lerp(effectConfig.minOpacity ?? 0.35, effectConfig.maxOpacity ?? 1, depth01);

		p.age = 0;
		p.life = rand(8, 16);

		return p;
	}

	function createParticle(mode = "top") {
		const p = {
			x: 0,
			y: 0,
			baseX: 0,
			baseY: 0,

			w: 8,
			h: 24,

			vx: 0,
			vy: 1,

			depth: 1,
			depth01: 1,
			scale: 1,

			rotation: 0,
			rotationSpeed: 0,

			swingPhase: 0,
			swingSpeed: 1,
			swingAmp: 16,

			flipPhase: 0,
			flipSpeed: 1,

			color: "#ffb703",

			hasBlur: false,
			blur: 0,

			opacity: 1,

			age: 0,
			life: 10,

			type: "ribbon",
		};

		return resetParticle(p, mode);
	}

	function spawnParticles() {
		particles.length = 0;

		const count = Math.floor(clamp(effectConfig.count ?? 90, 0, 300));
		const mode = effectConfig.mode === "burstFall" ? "burst" : "random";

		for (let i = 0; i < count; i++) {
			// 初始随机铺满屏幕，避免刚播放时顶部慢慢掉下来导致画面空。
			particles.push(createParticle(mode));
		}
	}

	function getLifeAlpha(p) {
		if (effectConfig.lifeFade === false) return 1;
		if (!p.life) return 1;

		const progress = clamp(p.age / p.life, 0, 1);
		const fadeRatio = 0.16;

		if (progress < fadeRatio) {
			return progress / fadeRatio;
		}

		if (progress > 1 - fadeRatio) {
			return (1 - progress) / fadeRatio;
		}

		return 1;
	}

	function updateParticle(p, dt) {
		p.age += dt;

		const frameRatio = dt * 60;

		if (p.mode === "burstFall") {
			const damping = Math.pow(effectConfig.burstDamping ?? 0.985, frameRatio);
			p.vx *= damping;
			p.vy = p.vy * damping + (effectConfig.gravity ?? 0.34) * frameRatio;
		}

		p.baseY += p.vy * frameRatio;
		p.baseX += p.vx * frameRatio;

		p.swingPhase += p.swingSpeed * dt;
		p.flipPhase += p.flipSpeed * dt;
		p.rotation += p.rotationSpeed * frameRatio;

		const swingX = Math.sin(p.swingPhase) * p.swingAmp;
		const softFloatX = Math.sin(p.swingPhase * 0.47 + p.depth * 10) * p.swingAmp * 0.25;

		p.x = p.baseX + swingX + softFloatX;
		p.y = p.baseY;

		const { baseW, baseH } = getViewSize();
		const margin = Math.max(p.w, p.h) * 4 + 60;

		if (p.y > baseH + margin || p.x < -margin || p.x > baseW + margin) {
			if (p.mode === "burstFall") {
				p.age = p.life;
				return;
			}
			resetParticle(p, "top");
		}
	}

	function drawRibbonShape(p, alpha) {
		const w = p.w;
		const h = p.h;

		// 翻转感：模拟彩带在空中翻面，scaleY 越小说明越接近侧面。
		const flip = Math.sin(p.flipPhase);
		const flipScale = 0.35 + Math.abs(flip) * 0.65;

		ctx.scale(1, flipScale);

		if (p.image) {
			const iw = p.image.naturalWidth || p.image.width, ih = p.image.naturalHeight || p.image.height;
			if (iw > 0 && ih > 0 && p.image.complete !== false) {
				const ratio = Math.min(w / iw, h / ih);
				ctx.drawImage(p.image, -iw * ratio / 2, -ih * ratio / 2, iw * ratio, ih * ratio);
			}
			return;
		}

		if (effectConfig.curve) {
			// 弯曲彩带：用贝塞尔画一个轻微 S 形四边形。
			const curve = w * 0.45 * Math.sin(p.swingPhase);

			ctx.beginPath();
			ctx.moveTo(-w / 2, -h / 2);
			ctx.bezierCurveTo(-w / 2 + curve, -h * 0.18, -w / 2 - curve, h * 0.18, -w / 2, h / 2);
			ctx.lineTo(w / 2, h / 2);
			ctx.bezierCurveTo(w / 2 - curve, h * 0.18, w / 2 + curve, -h * 0.18, w / 2, -h / 2);
			ctx.closePath();
			ctx.fill();
		} else {
			ctx.fillRect(-w / 2, -h / 2, w, h);
		}

		if (effectConfig.highlight) {
			// 高光线，增强近处彩带的质感。
			ctx.globalAlpha = alpha * 0.28;
			ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
			ctx.lineWidth = Math.max(0.4, w * 0.12);
			ctx.beginPath();
			ctx.moveTo(-w * 0.16, -h * 0.42);
			ctx.lineTo(-w * 0.16, h * 0.42);
			ctx.stroke();
		}
	}

	function drawParticle(p) {
		const lifeAlpha = getLifeAlpha(p);
		const alpha = clamp((effectConfig.opacity ?? 1) * p.opacity * lifeAlpha, 0, 1);

		if (alpha <= 0.002) return;

		ctx.save();

		ctx.globalCompositeOperation = effectConfig.blendMode || "source-over";
		ctx.globalAlpha = alpha;

		// 虚化彩带和清晰彩带混合。
		if (p.blur > 0 && typeof ctx.filter !== "undefined") {
			ctx.filter = `blur(${p.blur}px)`;
		}

		ctx.translate(p.x, p.y);
		ctx.rotate(p.rotation);

		ctx.fillStyle = p.color;
		drawRibbonShape(p, alpha);

		ctx.restore();
	}

	function init(ctx2) {
		runtime = ctx2.runtime;
		viewport = ctx2.viewport;

		canvas = runtime.canvases.canvas2d;

		if (!canvas) {
			throw new Error("[canvasRibbonFall] canvas2d is required");
		}

		ctx = canvas.getContext("2d");
		applyCanvasView(viewport.view);
	}

	function play(opts = {}) {
		if (!ctx) return;

		const { baseExt = {} } = opts;
		images = resolveImages(opts);

		effectConfig = {
			...defaultConfig,
			...baseExt,
		};

		if (effectConfig.maxW < effectConfig.minW) {
			const temp = effectConfig.maxW;
			effectConfig.maxW = effectConfig.minW;
			effectConfig.minW = temp;
		}

		if (effectConfig.maxH < effectConfig.minH) {
			const temp = effectConfig.maxH;
			effectConfig.maxH = effectConfig.minH;
			effectConfig.minH = temp;
		}

		if (effectConfig.maxDepth < effectConfig.minDepth) {
			const temp = effectConfig.maxDepth;
			effectConfig.maxDepth = effectConfig.minDepth;
			effectConfig.minDepth = temp;
		}

		paused = false;
		isActive = true;
		effectTime = 0;

		applyCanvasView(viewport.view);
		spawnParticles();
	}

	function pause() {
		paused = true;
	}

	function resume() {
		paused = false;
	}

	function clear() {
		particles.length = 0;
		isActive = false;
		effectTime = 0;
		clearScreen();
	}

	function update(dt) {
		if (!ctx || paused) return;
		if (!isActive || !particles.length) return;

		effectTime += dt;

		if (effectConfig.duration !== -1 && effectTime * 1000 >= effectConfig.duration) {
			clear();
			return;
		}

		// 持续下落效果需要每帧透明清屏后重绘。
		// 注意：如果多个 Canvas 2D 插件共用同一个 canvas，可能互相清屏。
		clearScreen();
		setDrawTransform(viewport.view);

		for (let i = 0; i < particles.length; i++) {
			const p = particles[i];

			updateParticle(p, dt);
			drawParticle(p);
		}
	}

	function resize(view) {
		applyCanvasView(view);
	}

	function destroy() {
		clear();

		particles = [];
		images = [];
		imageCache.clear();
		canvas = null;
		ctx = null;
		runtime = null;
		viewport = null;
	}

	return {
		name: "canvasRibbonFall",
		getStats: () => ({ particles: particles.length }),
		init,
		play,
		pause,
		resume,
		clear,
		update,
		resize,
		destroy,
	};
}
