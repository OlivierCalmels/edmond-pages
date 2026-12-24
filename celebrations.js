// Generated from Iris, packages/celebrations. Do not edit: run `pnpm build:standalone` there.
var IrisCelebrations = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// src/stage.ts
	const COLORS = [
		"#ffd23f",
		"#ff5a3c",
		"#38b6ff",
		"#5fd068",
		"#ff6fb5",
		"#b07cff"
	];
	const OVERLAY_CSS = `
.iris-celebration{position:fixed;inset:0;z-index:900;overflow:hidden;pointer-events:none;transition:opacity .35s}
.iris-celebration--out{opacity:0}
.iris-celebration__dim{position:absolute;inset:0;background:#0b1030;opacity:var(--iris-celebration-dim,0);animation:iris-celebration-fade .3s}
.iris-celebration__canvas{position:absolute;inset:0;width:100%;height:100%}
.iris-celebration__message{position:absolute;left:0;right:0;top:20%;padding:0 16px;text-align:center;font:800 clamp(44px,14vw,104px)/1.05 var(--iris-celebration-font,ui-rounded,system-ui,sans-serif);color:#ffd23f;-webkit-text-stroke:.14em #1d2560;paint-order:stroke fill;animation:iris-celebration-pop .6s cubic-bezier(.2,1.8,.5,1) both}
@keyframes iris-celebration-fade{from{opacity:0}}
@keyframes iris-celebration-pop{from{transform:scale(.2) rotate(-8deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.iris-celebration *{animation:none!important}}
@media print{.iris-celebration{display:none}}`;
	const FADE_MS = 350;
	const MAX_PIXEL_RATIO = 2;
	const MAX_STEP_S = .05;
	const random = (min, max) => min + Math.random() * (max - min);
	const pick = (items) => items[Math.floor(Math.random() * items.length)] ?? items[0];
	const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
	/** Adds a stylesheet once per page. Styles are injected so that one script file is enough. */
	const injectStyles = (id, css) => {
		if (document.querySelector(`#${id}`) !== null) return;
		const style = document.createElement("style");
		style.id = id;
		style.textContent = css;
		document.head.append(style);
	};
	/** Runs a painter on a full-size canvas until `duration` or until the returned function is called. */
	const paintCanvas = (canvas, duration, paint) => {
		const context = canvas.getContext("2d");
		if (context === null) return () => void 0;
		const start = performance.now();
		let last = start;
		let request = 0;
		const tick = (now) => {
			const ratio = Math.min(MAX_PIXEL_RATIO, devicePixelRatio || 1);
			const width = innerWidth;
			const height = innerHeight;
			if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
				canvas.width = Math.round(width * ratio);
				canvas.height = Math.round(height * ratio);
			}
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			if (now - start > duration || !canvas.isConnected) return;
			const dt = Math.min(MAX_STEP_S, Math.max(0, (now - last) / 1e3));
			last = now;
			paint(context, {
				dt,
				height,
				t: Math.max(0, (now - start) / 1e3),
				width
			});
			context.globalAlpha = 1;
			request = requestAnimationFrame(tick);
		};
		request = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(request);
	};
	let current = null;
	/** Stops the overlay celebration in progress, if any. */
	const stopCelebration = () => current?.stop();
	/**
	* Plays a painter above the page without blocking it: taps go through, and a new
	* celebration replaces the previous one. With reduced motion, only the message shows.
	*/
	const playOverlay = (options, paint) => {
		stopCelebration();
		injectStyles("iris-celebration-css", OVERLAY_CSS);
		const calm = prefersReducedMotion();
		const root = document.createElement("div");
		root.className = "iris-celebration";
		root.dataset["iris"] = "celebration";
		root.setAttribute("aria-hidden", "true");
		root.style.setProperty("--iris-celebration-dim", String(calm ? 0 : options.dim));
		const dim = document.createElement("div");
		dim.className = "iris-celebration__dim";
		const canvas = document.createElement("canvas");
		canvas.className = "iris-celebration__canvas";
		root.append(dim, canvas);
		if (options.message !== "") {
			const message = document.createElement("div");
			message.className = "iris-celebration__message";
			message.textContent = options.message;
			root.append(message);
		}
		document.body.append(root);
		const stopPainting = calm ? () => void 0 : paintCanvas(canvas, options.duration, paint);
		let resolve = () => void 0;
		const finished = new Promise((done) => {
			resolve = done;
		});
		const stop = () => {
			clearTimeout(fadeTimer);
			clearTimeout(endTimer);
			stopPainting();
			root.remove();
			if (current === celebration) current = null;
			resolve();
		};
		const fadeTimer = setTimeout(() => root.classList.add("iris-celebration--out"), Math.max(0, options.duration - FADE_MS));
		const endTimer = setTimeout(stop, options.duration);
		const celebration = {
			finished,
			stop
		};
		current = celebration;
		return celebration;
	};
	// src/dialog.ts
	const DIALOG_CSS = `
.iris-celebration-dialog{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;color:#fff;background:radial-gradient(circle at 50% 42%,#2f6b4a,#12301f 62%,#0a1c12);font-family:var(--iris-celebration-font,ui-rounded,system-ui,sans-serif)}
.iris-celebration-dialog::backdrop{background:#0a1c12}
.iris-celebration-dialog>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.iris-celebration-dialog__title,.iris-celebration-dialog__text,.iris-celebration-dialog__button{position:relative;z-index:1}
.iris-celebration-dialog__title{font-size:46px;font-weight:800;line-height:1.05;margin:0;color:#ffd23f;text-wrap:balance}
.iris-celebration-dialog__text{font-size:19px;font-weight:700;line-height:1.4;margin:0;max-width:330px}
.iris-celebration-dialog__button{margin-top:8px;min-height:48px;padding:14px 20px;border:3px solid #fff;border-radius:16px;background:#ffd23f;color:#12301f;font:inherit;font-size:18px;font-weight:800;cursor:pointer}
.iris-celebration-dialog--out{animation:iris-dialog-out .3s .3s forwards}
@keyframes iris-dialog-out{to{opacity:0}}
@media (prefers-reduced-motion:reduce){.iris-celebration-dialog,.iris-celebration-dialog *{animation:none!important}}`;
	const LEAVE_MS = 600;
	/** Creates an element with a class and optional text. Text is never parsed as HTML. */
	const element = (tag, className, text) => {
		const node = document.createElement(tag);
		node.className = className;
		if (text !== void 0) node.textContent = text;
		return node;
	};
	/** Opens a full-screen modal scene. Escape and `stop()` close it, and focus goes back where it was. */
	const openDialog = (className, label, onClose) => {
		injectStyles("iris-celebration-dialog-css", DIALOG_CSS);
		const root = element("dialog", `iris-celebration-dialog ${className}`);
		root.setAttribute("aria-label", label);
		document.body.append(root);
		let leaving = false;
		let resolve = () => void 0;
		const finished = new Promise((done) => {
			resolve = done;
		});
		const stop = () => {
			if (leaving) return;
			leaving = true;
			root.classList.add("iris-celebration-dialog--out");
			setTimeout(() => {
				root.close();
				root.remove();
				onClose?.();
				resolve();
			}, prefersReducedMotion() ? 0 : LEAVE_MS);
		};
		root.addEventListener("cancel", (event) => {
			event.preventDefault();
			stop();
		});
		return {
			finished,
			root,
			stop
		};
	};
	// src/overlays.ts
	const TAU = Math.PI * 2;
	const RISE_S = .5;
	const SPARKS_PER_BURST = 64;
	/** Fireworks: rockets rise from the bottom and burst. */
	const createFireworks = (durationMs) => {
		const rockets = [];
		const lastStart = Math.max(.1, durationMs / 1e3 - 1.7);
		for (let start = 0; start <= lastStart; start += random(.13, .24)) rockets.push({
			color: pick(COLORS),
			exploded: false,
			start,
			x: random(.12, .88),
			y: random(.12, .5)
		});
		let sparks = [];
		const burst = (rocket, width, height) => {
			const speed = Math.min(width, height) * random(.5, .8);
			const ring = Math.random() < .3;
			const second = pick(COLORS);
			for (let index = 0; index < SPARKS_PER_BURST; index += 1) {
				const angle = index / SPARKS_PER_BURST * TAU;
				const velocity = speed * (ring ? 1 : Math.sqrt(random(.05, 1)));
				const maxLife = random(.8, 1.25);
				sparks.push({
					color: index % 3 === 0 ? second : rocket.color,
					life: maxLife,
					maxLife,
					vx: Math.cos(angle) * velocity,
					vy: Math.sin(angle) * velocity,
					x: rocket.x * width,
					y: rocket.y * height
				});
			}
		};
		return (context, { dt, height, t, width }) => {
			context.lineCap = "round";
			for (const rocket of rockets) {
				const progress = (t - rocket.start) / RISE_S;
				if (progress < 0 || rocket.exploded) continue;
				if (progress >= 1) {
					rocket.exploded = true;
					burst(rocket, width, height);
					continue;
				}
				const eased = 1 - (1 - progress) ** 2;
				const y = height + (rocket.y * height - height) * eased;
				context.strokeStyle = rocket.color;
				context.lineWidth = 4;
				context.beginPath();
				context.moveTo(rocket.x * width, y);
				context.lineTo(rocket.x * width, y + 40 * (1 - progress) + 8);
				context.stroke();
			}
			sparks = sparks.filter((spark) => spark.life > 0);
			const drag = Math.exp(-2.6 * dt);
			for (const spark of sparks) {
				spark.life -= dt;
				spark.vx *= drag;
				spark.vy = spark.vy * drag + 170 * dt;
				spark.x += spark.vx * dt;
				spark.y += spark.vy * dt;
				const left = Math.max(0, spark.life / spark.maxLife);
				context.globalAlpha = Math.min(1, left * 1.8);
				context.strokeStyle = spark.color;
				context.lineWidth = 2 + 3.5 * left;
				context.beginPath();
				context.moveTo(spark.x, spark.y);
				context.lineTo(spark.x - spark.vx * .13, spark.y - spark.vy * .13);
				context.stroke();
			}
		};
	};
	/** Confetti thrown from both bottom corners (`corners`) or from the middle (`center`). */
	const createConfetti = (origin = "corners") => {
		let pieces = null;
		const throwPieces = (width, height) => Array.from({ length: 150 }, (_, index) => {
			const side = index % 2 === 0 ? 1 : -1;
			const angle = origin === "center" ? -Math.PI / 2 + random(-1.15, 1.15) : -Math.PI / 2 + side * random(.08, .75);
			const speed = origin === "center" ? random(300, 960) : height * random(1.1, 2.3);
			const cornerX = side === 1 ? -10 : width + 10;
			return {
				angle: random(0, 6),
				color: COLORS[index % COLORS.length] ?? COLORS[0],
				size: random(7, 14),
				spin: random(-9, 9),
				vx: Math.cos(angle) * speed * .8,
				vy: Math.sin(angle) * speed,
				x: origin === "center" ? width / 2 : cornerX,
				y: origin === "center" ? height * .42 : height * .95
			};
		});
		return (context, { dt, height, width }) => {
			pieces ?? (pieces = throwPieces(width, height));
			for (const piece of pieces) {
				piece.vx *= Math.exp(-.9 * dt);
				piece.vy = piece.vy * Math.exp(-1.3 * dt) + 1e3 * dt;
				piece.x += piece.vx * dt;
				piece.y += piece.vy * dt;
				piece.angle += piece.spin * dt;
				context.save();
				context.translate(piece.x, piece.y);
				context.rotate(piece.angle);
				context.scale(1, Math.cos(piece.angle * 2.3));
				context.fillStyle = piece.color;
				context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * .66);
				context.restore();
			}
		};
	};
	/** Balloons float up across the screen. */
	const createBalloons = (durationMs) => {
		const seconds = durationMs / 1e3;
		const balloons = Array.from({ length: 18 }, (_, index) => ({
			color: COLORS[index % COLORS.length] ?? COLORS[0],
			delay: random(0, seconds * .35),
			phase: random(0, TAU),
			radius: random(24, 42),
			speed: random(1.5, 2.1) / seconds,
			x: (index + random(.1, .9)) / 18
		}));
		return (context, { height, t, width }) => {
			for (const { color, delay, phase, radius, speed, x } of balloons) {
				if (t < delay) continue;
				const left = x * width + Math.sin(t * 2 + phase) * 14;
				const top = height + radius * 2 - (t - delay) * speed * (height + radius * 4);
				context.save();
				context.translate(left, top);
				context.rotate(Math.sin(t * 2 + phase) * .12);
				context.strokeStyle = "#8a93a8";
				context.lineWidth = 1.5;
				context.beginPath();
				context.moveTo(0, radius * 1.25);
				context.quadraticCurveTo(Math.sin(t * 3 + phase) * 12, radius * 2, 0, radius * 2.9);
				context.stroke();
				context.fillStyle = color;
				context.beginPath();
				context.ellipse(0, 0, radius, radius * 1.2, 0, 0, TAU);
				context.fill();
				context.beginPath();
				context.moveTo(0, radius * 1.15);
				context.lineTo(-radius * .18, radius * 1.4);
				context.lineTo(radius * .18, radius * 1.4);
				context.fill();
				context.fillStyle = "#ffffff99";
				context.beginPath();
				context.ellipse(-radius * .36, -radius * .5, radius * .16, radius * .3, .5, 0, TAU);
				context.fill();
				context.restore();
			}
		};
	};
	/** Glittering gold falling over the whole screen, from the treasure of « Mon livre d'aventures ». */
	const createGoldRain = (durationMs) => {
		let grains = [];
		const pourUntil = durationMs / 1e3 - 1;
		return (context, { dt, height, t, width }) => {
			if (t < pourUntil && grains.length < 140) for (let index = 0; index < 3; index += 1) grains.push({
				phase: random(0, 7),
				radius: random(2, 5.5),
				speed: random(160, 420),
				spin: random(2, 6),
				x: random(0, width),
				y: random(-72, -12)
			});
			grains = grains.filter((grain) => grain.y < height + 15);
			for (const grain of grains) {
				grain.y += grain.speed * dt;
				grain.phase += grain.spin * dt;
				grain.x += Math.sin(grain.phase) * 18 * dt;
				const shine = Math.abs(Math.cos(grain.phase * 1.7));
				context.fillStyle = shine > .8 ? "#fff6cf" : "#ffc12e";
				context.globalAlpha = .55 + .45 * shine;
				context.beginPath();
				context.ellipse(grain.x, grain.y, grain.radius, grain.radius * (.25 + .75 * shine), grain.phase, 0, TAU);
				context.fill();
			}
		};
	};
	const withDefaults = (options, dim, duration) => ({
		dim: options.dim ?? dim,
		duration: options.duration ?? duration,
		message: options.message ?? ""
	});
	/** Fireworks over the page. The page is dimmed so that the sparks stand out. */
	const fireworks = (options = {}) => {
		const settings = withDefaults(options, .72, 3200);
		return playOverlay(settings, createFireworks(settings.duration));
	};
	/** Confetti thrown from both bottom corners. */
	const confetti = (options = {}) => playOverlay(withDefaults(options, 0, 3e3), createConfetti());
	/** Balloons floating up. */
	const balloons = (options = {}) => {
		const settings = withDefaults(options, 0, 3200);
		return playOverlay(settings, createBalloons(settings.duration));
	};
	/** Gold rain over the page. */
	const goldRain = (options = {}) => {
		const settings = withDefaults(options, .55, 3500);
		return playOverlay(settings, createGoldRain(settings.duration));
	};
	const SURPRISES = [
		fireworks,
		confetti,
		balloons
	];
	let previous = null;
	/** Fireworks, confetti or balloons at random, never the same one twice in a row. */
	const surprise = (options = {}) => {
		const others = SURPRISES.filter((play) => play !== previous);
		const play = others[Math.floor(Math.random() * others.length)] ?? fireworks;
		previous = play;
		return play(options);
	};
	// src/letter-temple.ts
	const CSS$1 = `
.iris-temple__in{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:env(safe-area-inset-top) 18px env(safe-area-inset-bottom);text-align:center;box-sizing:border-box}
.iris-temple__scene{position:relative;width:320px;height:330px;flex:none;zoom:var(--iris-temple-zoom,1);animation:iris-temple-pop .5s cubic-bezier(.2,1.6,.5,1) both}
.iris-temple__rays{pointer-events:none;position:absolute;left:50%;top:205px;width:1100px;height:1100px;margin:-550px;border-radius:50%;background:repeating-conic-gradient(#ffd23f66 0 9deg,#ffd23f00 9deg 22deg);-webkit-mask:radial-gradient(#000,#0000 66%);mask:radial-gradient(#000,#0000 66%);animation:iris-temple-turn 26s linear infinite,iris-temple-show .9s 1.5s both}
.iris-temple__scene>svg{position:absolute;inset:0;width:100%;height:100%}
.iris-temple__bay{position:absolute;left:100px;top:122px;width:120px;height:166px;perspective:520px;background:radial-gradient(ellipse at 50% 60%,#fffdf0,#ffe27a 45%,#f0a422);box-shadow:0 0 70px 26px #ffd23f99;animation:iris-temple-glow 1.4s .9s both}
.iris-temple__door{position:absolute;top:0;width:60px;height:166px}
.iris-temple__door svg{display:block;width:100%;height:100%}
.iris-temple__door--left{left:0;transform-origin:0 50%;transform:rotateY(-108deg);animation:iris-temple-door 1.3s 1s cubic-bezier(.6,0,.25,1) both,iris-temple-shake .1s .45s 5}
.iris-temple__door--right{right:0;transform-origin:100% 50%;transform:rotateY(108deg);animation:iris-temple-door 1.3s 1s cubic-bezier(.6,0,.25,1) both,iris-temple-shake .1s .5s 5}
.iris-temple__letters{position:absolute;left:0;right:0;top:142px;display:flex;justify-content:center;flex-wrap:wrap;gap:8px}
.iris-temple__letters b{box-sizing:border-box;display:grid;place-items:center;width:var(--iris-letter,112px);height:var(--iris-letter,112px);font-size:calc(var(--iris-letter,112px)*.71);font-weight:800;line-height:1;border-radius:23%;background:#ffd23f;color:#12301f;border:4px solid #fff;box-shadow:0 8px 24px #0008;animation:iris-temple-out 1.1s calc(1.9s + var(--iris-rank)*.22s) cubic-bezier(.2,1.35,.45,1) both,iris-temple-dance 1.5s calc(3.1s + var(--iris-rank)*.22s) ease-in-out infinite}
.iris-temple .iris-celebration-dialog__title{animation:iris-temple-pop .6s 2.7s cubic-bezier(.2,1.8,.5,1) both}
.iris-temple .iris-celebration-dialog__text{animation:iris-temple-show .5s 3s both}
.iris-temple .iris-celebration-dialog__button{animation:iris-temple-pop .5s 3.3s cubic-bezier(.2,1.6,.5,1) both}
.iris-temple.iris-celebration-dialog--out .iris-temple__letters b{animation:iris-temple-collect .45s ease-in forwards}
@keyframes iris-temple-pop{from{transform:scale(.3);opacity:0}}
@keyframes iris-temple-show{from{opacity:0}}
@keyframes iris-temple-turn{to{transform:rotate(360deg)}}
@keyframes iris-temple-glow{from{box-shadow:0 0 0 0 #ffd23f00}}
@keyframes iris-temple-door{from{transform:none}}
@keyframes iris-temple-shake{50%{transform:translateX(2.5px)}}
@keyframes iris-temple-out{from{transform:translateY(60px) scale(.05) rotate(-200deg);opacity:0}25%{opacity:1}}
@keyframes iris-temple-dance{50%{transform:translateY(-9px) rotate(4deg)}}
@keyframes iris-temple-collect{to{transform:translateY(340px) scale(.2) rotate(120deg);opacity:0}}`;
	const column = (x) => `<path d="M${x - 13} 122h26v10h-26zM${x - 13} 278h26v10h-26z" fill="#f3e2b5"/><path d="M${x - 9} 132h18l1.5 146h-21z" fill="#e2c98f"/><path d="M${x - 4} 134v142M${x + 3} 134v142" stroke="#b99a5b" stroke-width="2"/>`;
	const templeSvg = (sign) => `<svg viewBox="0 0 320 330" aria-hidden="true"><path d="M6 318h308v12H6zM20 303h280v15H20zM34 288h252v15H34z" fill="#d9bf85"/><path d="M6 318h308M20 303h280M34 288h252" stroke="#fff3d0" stroke-width="3"/><path fill-rule="evenodd" d="M40 118h240v170H40zM100 122v166h120V122z" fill="#a98a4e"/>${[
		50,
		84,
		236,
		270
	].map((x) => column(x)).join("")}<path d="M28 98h264v24H28z" fill="#efdba8"/><path d="M28 100h264" stroke="#fff3d0" stroke-width="4"/><path d="M42 110h236" stroke="#b99a5b" stroke-width="4" stroke-dasharray="10 8"/><path d="M160 14 306 98H14z" fill="#efdba8"/><path d="M160 32 262 90H58z" fill="#8ad6f2"/><path d="M160 14 306 98H14z" fill="none" stroke="#fff3d0" stroke-width="4" stroke-linejoin="round"/><g transform="translate(157 69) scale(.8)">${sign}</g></svg>`;
	const doorSvg = (left) => `<svg viewBox="0 0 60 166" aria-hidden="true"><g${left ? "" : " transform=\"translate(60 0) scale(-1 1)\""}><path d="M0 0h60v166H0z" fill="#8c7446"/><path d="M5 6h55v154H5z" fill="#b59a62"/><path d="M60 0v166" stroke="#5e4c2a" stroke-width="2"/><path d="M60 58a25 25 0 0 0 0 50" fill="#ffd23f" stroke="#6b5730" stroke-width="3"/><path d="M60 48V36M43 53l-7-10M31 66l-11-6M27 83H15M31 100l-11 6M43 113l-7 10M60 118v12" stroke="#6b5730" stroke-width="4" stroke-linecap="round"/><path d="M14 18h36M14 148h36" stroke="#6b5730" stroke-width="3"/></g></svg>`;
	let audio = null;
	const playFanfare = () => {
		try {
			audio ?? (audio = new AudioContext());
			const context = audio;
			context.resume();
			const start = context.currentTime + .05;
			const volume = context.createGain();
			volume.gain.value = .5;
			volume.connect(context.destination);
			const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
			const samples = buffer.getChannelData(0);
			let level = 0;
			for (let index = 0; index < samples.length; index += 1) {
				level = level * .97 + (Math.random() * 2 - 1) * .1;
				samples[index] = level * 3;
			}
			const rumble = context.createBufferSource();
			rumble.buffer = buffer;
			const filter = context.createBiquadFilter();
			filter.type = "lowpass";
			filter.frequency.value = 320;
			const swell = context.createGain();
			swell.gain.setValueAtTime(0, start);
			swell.gain.linearRampToValueAtTime(.5, start + .5);
			swell.gain.linearRampToValueAtTime(1, start + 1.2);
			swell.gain.linearRampToValueAtTime(0, start + 1.95);
			rumble.connect(filter).connect(swell).connect(volume);
			rumble.start(start);
			const note = (frequency, at, length, type, gain) => {
				const oscillator = context.createOscillator();
				oscillator.type = type;
				oscillator.frequency.value = frequency;
				const envelope = context.createGain();
				envelope.gain.setValueAtTime(0, start + at);
				envelope.gain.linearRampToValueAtTime(gain, start + at + .015);
				envelope.gain.exponentialRampToValueAtTime(.001, start + at + length);
				oscillator.connect(envelope).connect(volume);
				oscillator.start(start + at);
				oscillator.stop(start + at + length + .05);
			};
			for (const [index, frequency] of [
				784,
				988,
				1175,
				1568,
				1976,
				2349
			].entries()) note(frequency, 1.55 + index * .075, .7, "sine", .16);
			for (const [frequency, at, length] of [
				[
					523,
					0,
					.2
				],
				[
					659,
					.15,
					.2
				],
				[
					784,
					.3,
					.2
				],
				[
					1047,
					.45,
					.9
				],
				[
					784,
					.45,
					.9
				],
				[
					659,
					.45,
					.9
				]
			]) {
				note(frequency, 2.45 + at, length, "triangle", .24);
				note(frequency, 2.45 + at, length, "square", .035);
			}
		} catch {}
	};
	const letterSize = (count) => {
		if (count > 2) return "62px";
		return count === 2 ? "84px" : "112px";
	};
	/**
	* The doors of a temple open and the letters just won fly out, with confetti and a fanfare.
	* Full-screen modal, from « Mon livre d'aventures ». Call it from a click so that sound is allowed.
	*/
	const letterTemple = ({ buttonLabel = "Continuer", letters, onClose, signSvg = "", sound = true, text = "", title = "Bravo !" }) => {
		injectStyles("iris-temple-css", CSS$1);
		const { finished, root, stop } = openDialog("iris-temple", title, onClose);
		const openedAt = performance.now();
		root.style.setProperty("--iris-temple-zoom", String(Math.max(.6, Math.min(1.15, innerHeight / 680))));
		const scene = element("div", "iris-temple__scene");
		scene.innerHTML = `<div class="iris-temple__rays"></div>${templeSvg(signSvg)}<div class="iris-temple__bay"><div class="iris-temple__door iris-temple__door--left">${doorSvg(true)}</div><div class="iris-temple__door iris-temple__door--right">${doorSvg(false)}</div></div>`;
		const row = element("div", "iris-temple__letters");
		row.style.setProperty("--iris-letter", letterSize(letters.length));
		for (const [rank, letter] of letters.entries()) {
			const tile = document.createElement("b");
			tile.textContent = letter;
			tile.style.setProperty("--iris-rank", String(rank));
			row.append(tile);
		}
		scene.append(row);
		const button = element("button", "iris-celebration-dialog__button", buttonLabel);
		button.type = "button";
		button.addEventListener("click", () => {
			if (performance.now() - openedAt > 1500) stop();
		});
		const inside = element("div", "iris-temple__in");
		inside.append(scene, element("h2", "iris-celebration-dialog__title", title), element("p", "iris-celebration-dialog__text", text), button);
		const canvas = document.createElement("canvas");
		canvas.setAttribute("aria-hidden", "true");
		root.append(inside, canvas);
		root.showModal();
		if (sound) playFanfare();
		if (!prefersReducedMotion()) setTimeout(() => {
			if (root.isConnected) paintCanvas(canvas, 5200, createConfetti("center"));
		}, 2350);
		return {
			finished,
			stop
		};
	};
	// src/treasure-chest.ts
	const CSS = `
.iris-chest__in{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:env(safe-area-inset-top) 18px env(safe-area-inset-bottom);text-align:center;box-sizing:border-box}
.iris-chest__box{position:relative;flex:none;width:min(92vw,56vh,460px);aspect-ratio:4/5;padding:0;border:0;background:none;cursor:pointer;animation:iris-chest-in .7s cubic-bezier(.2,1.5,.5,1) both}
.iris-chest__box>*{position:absolute;inset:0;width:100%;height:100%;display:block}
.iris-chest__box>[hidden]{display:none}
.iris-chest__box--shock{animation:iris-chest-shake .5s linear}
.iris-chest__flash{position:absolute;inset:0;background:#fff6d8;opacity:0;pointer-events:none}
.iris-chest__flash--on{animation:iris-chest-flash .75s ease-out}
.iris-chest__video{position:absolute;width:2px;height:2px;opacity:.01;pointer-events:none}
.iris-chest__end{display:flex;flex-direction:column;align-items:center;gap:10px;min-height:150px}
@keyframes iris-chest-in{from{transform:scale(.2) translateY(60px);opacity:0}}
@keyframes iris-chest-flash{0%{opacity:0}9%{opacity:.92}100%{opacity:0}}
@keyframes iris-chest-shake{0%,100%{translate:0 0}15%{translate:-9px 6px}30%{translate:8px -7px}45%{translate:-6px -4px}60%{translate:5px 4px}80%{translate:-2px 2px}}`;
	/** Moments of the video, in seconds: the lid bursts open, then the scene settles. */
	const SHOCK_S = 1.5;
	const SETTLED_S = 5.6;
	const RAIN_MS = 7e3;
	const VERTEX = "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
	const FRAGMENT = "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float y=clamp(u.y,.002,.998)*.5;vec3 c=texture2D(t,vec2(u.x,y)).rgb;float a=clamp((texture2D(t,vec2(u.x,y+.5)).g-.015)/.97,0.,1.);gl_FragColor=vec4(max(c-.012,0.)*1.012,a);}";
	const script = typeof document === "undefined" ? null : document.currentScript;
	const defaultAssets = script instanceof HTMLScriptElement && script.src !== "" ? new URL("treasure/", script.src).href : null;
	/**
	* Returns a function drawing the current video frame, or `null` without WebGL.
	* The H.264 video has no alpha: colour is in the top half and transparency in the bottom half.
	*/
	const createVideoPainter = (canvas, video) => {
		const gl = canvas.getContext("webgl", {
			alpha: true,
			premultipliedAlpha: true
		});
		if (gl === null) return null;
		const program = gl.createProgram();
		for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
			const shader = gl.createShader(type);
			if (shader === null) return null;
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		gl.linkProgram(program);
		if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) return null;
		gl.useProgram(program);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
			-1,
			-1,
			1,
			-1,
			-1,
			1,
			1,
			1
		]), gl.STATIC_DRAW);
		const position = gl.getAttribLocation(program, "p");
		gl.enableVertexAttribArray(position);
		gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
		for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
		return () => {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		};
	};
	/**
	* A treasure chest appears. One tap bursts it open: flash, shake, then a rain of gold.
	* Full-screen modal, from « Mon livre d'aventures » (without its camera mode).
	* Without video, WebGL or motion, the open chest is shown as a picture.
	*/
	const treasureChest = ({ assetsUrl, buttonLabel = "Continuer", hint = "Touche le coffre !", onClose, sound = true, text = "", title = "Le trésor est à toi !" } = {}) => {
		const folder = assetsUrl ?? defaultAssets;
		if (folder === null) throw new Error("treasureChest: assetsUrl is required when the standalone script is not used");
		const base = folder.endsWith("/") ? folder : `${folder}/`;
		const calm = prefersReducedMotion();
		injectStyles("iris-chest-css", CSS);
		let objectUrl = "";
		let request = 0;
		const { finished, root, stop } = openDialog("iris-chest", title, () => {
			cancelAnimationFrame(request);
			video.pause();
			if (objectUrl !== "") URL.revokeObjectURL(objectUrl);
			onClose?.();
		});
		const picture = element("img", "");
		picture.alt = "";
		picture.src = `${base}closed.webp`;
		const film = document.createElement("canvas");
		film.width = 640;
		film.height = 800;
		film.hidden = true;
		const box = element("button", "iris-chest__box");
		box.type = "button";
		box.setAttribute("aria-label", hint);
		box.append(picture, film);
		const video = element("video", "iris-chest__video");
		video.playsInline = true;
		video.setAttribute("aria-hidden", "true");
		const flash = element("div", "iris-chest__flash");
		const rain = document.createElement("canvas");
		rain.setAttribute("aria-hidden", "true");
		const end = element("div", "iris-chest__end");
		end.setAttribute("role", "status");
		end.append(element("p", "iris-celebration-dialog__text", hint));
		const inside = element("div", "iris-chest__in");
		inside.append(box, end);
		root.append(inside, rain, flash, video);
		root.showModal();
		const loaded = (async () => {
			try {
				const response = await fetch(`${base}chest.mp4`);
				if (!response.ok) return false;
				objectUrl = URL.createObjectURL(await response.blob());
				video.src = objectUrl;
				return true;
			} catch {
				return false;
			}
		})();
		const settle = () => {
			const button = element("button", "iris-celebration-dialog__button", buttonLabel);
			button.type = "button";
			button.addEventListener("click", stop);
			end.replaceChildren(element("h2", "iris-celebration-dialog__title", title));
			if (text !== "") end.append(element("p", "iris-celebration-dialog__text", text));
			end.append(button);
			button.focus();
		};
		const showPicture = () => {
			picture.src = `${base}open.webp`;
			settle();
		};
		const play = async () => {
			if (video.src === "" && !await loaded) return false;
			video.muted = !sound;
			try {
				await video.play();
				return true;
			} catch {}
			video.muted = true;
			try {
				await video.play();
				return true;
			} catch {
				return false;
			}
		};
		const open = async () => {
			box.disabled = true;
			end.replaceChildren();
			const paint = calm ? null : createVideoPainter(film, video);
			if (paint === null || !await play()) {
				showPicture();
				return;
			}
			let shocked = false;
			let settled = false;
			const tick = () => {
				if (!root.isConnected) return;
				const time = video.currentTime;
				if (video.readyState > 1) {
					paint();
					if (film.hidden && time > 0) {
						film.hidden = false;
						picture.hidden = true;
					}
				}
				if (!shocked && time > SHOCK_S) {
					shocked = true;
					box.classList.add("iris-chest__box--shock");
					flash.classList.add("iris-chest__flash--on");
					paintCanvas(rain, RAIN_MS, createGoldRain(RAIN_MS));
				}
				if (!settled && (time > SETTLED_S || video.ended)) {
					settled = true;
					settle();
				}
				if (!video.ended) request = requestAnimationFrame(tick);
			};
			request = requestAnimationFrame(tick);
		};
		box.addEventListener("click", () => void open());
		return {
			finished,
			stop
		};
	};
	exports.balloons = balloons;
	exports.confetti = confetti;
	exports.fireworks = fireworks;
	exports.goldRain = goldRain;
	exports.letterTemple = letterTemple;
	exports.stopCelebration = stopCelebration;
	exports.surprise = surprise;
	exports.treasureChest = treasureChest;
	return exports;
})({});
