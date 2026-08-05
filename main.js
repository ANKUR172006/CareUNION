import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap?.registerPlugin?.(ScrollTrigger);

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const isTouch = !finePointer || "ontouchstart" in window || navigator.maxTouchPoints > 0;
const isSmallMobile = window.innerWidth < 480;
const isMobile = window.innerWidth < 768;

const loader = $(".loader");
const pctEl = $("#pct");
const loaderBar = $(".loader__bar");

const state = {
  flavor: "lime",
  burst: 0,
  glow: new THREE.Color("#c6ff00"),
  glow2: new THREE.Color("#85ff4b"),
  scroll: 0,
  pointer: { x: 0, y: 0 },
  size: { w: window.innerWidth, h: window.innerHeight },
};

const flavors = {
  lime: { name: "Chocolate", glow: "#c6ff00", glow2: "#85ff4b", label: ["CARE UNION", "CHOCOLATE PROTEIN"] },
  vanilla: { name: "Vanilla", glow: "#eaffc7", glow2: "#c6ff00", label: ["CARE UNION", "VANILLA PROTEIN"] },
  cocoa: { name: "Plant", glow: "#85ff4b", glow2: "#4cff8b", label: ["CARE UNION", "PLANT PROTEIN"] },
};

const cursor = $(".cursor");
const cursorLabel = $(".cursor__label");
const cursorRing = $(".cursor__ring");

function setCursorLabel(v) {
  cursorLabel.textContent = v || "";
  gsap.to(cursorRing, { scale: v ? 1.15 : 0.9, duration: 0.2, ease: "power2.out" });
}

function bindParallax(selector) {
  $$(selector).forEach((el) => {
    if (el.dataset.parallaxBound) return;
    el.dataset.parallaxBound = "1";
    let rect;
    const onMove = (e) => {
      rect ||= el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      const dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      gsap.to(el, { x: dx * 10, y: dy * 8, duration: 0.25, ease: "power3.out" });
    };
    const onLeave = () => {
      rect = null;
      gsap.to(el, { x: 0, y: 0, duration: 0.35, ease: "power3.out" });
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
  });
}

if (finePointer) {
  gsap.set(cursor, { opacity: 1 });
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.15, ease: "power2.out" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.15, ease: "power2.out" });

  window.addEventListener("pointermove", (e) => {
    state.pointer.x = (e.clientX / state.size.w) * 2 - 1;
    state.pointer.y = -(e.clientY / state.size.h) * 2 + 1;
    xTo(e.clientX);
    yTo(e.clientY);
  });

  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest?.("[data-cursor]");
    if (!t) return;
    if (t.contains?.(e.relatedTarget)) return;
    setCursorLabel(t.getAttribute("data-cursor"));
  });
  document.addEventListener("pointerout", (e) => {
    const t = e.target.closest?.("[data-cursor]");
    if (!t) return;
    if (t.contains?.(e.relatedTarget)) return;
    setCursorLabel("");
  });
}

const LenisCtor = window.Lenis;
const lenis =
  prefersReduced || isTouch || !LenisCtor
    ? null
    : new LenisCtor({
      duration: 1.15,
      lerp: 0.09,
      smoothWheel: true,
      smoothTouch: false,
      wheelMultiplier: 0.9,
    });

if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  const raf = (time) => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const canvas = $("#stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmallMobile, alpha: true, powerPreference: isMobile ? "default" : "high-performance" });
const targetPixelRatio = isSmallMobile ? Math.min(window.devicePixelRatio, 1.5) : isMobile ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 2);
renderer.setPixelRatio(targetPixelRatio);
renderer.setSize(state.size.w, state.size.h, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#050505", 2.2, 11.5);

const camera = new THREE.PerspectiveCamera(38, state.size.w / state.size.h, 0.1, 50);
camera.position.set(0, 0.1, 6.2);

const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(-2.6, 2.8, 2.4);
scene.add(key);

const rim = new THREE.DirectionalLight(0xc6ff00, 1.1);
rim.position.set(2.6, 0.6, -2.6);
scene.add(rim);

const fill = new THREE.HemisphereLight(0xffffff, 0x0b0b0b, 0.55);
scene.add(fill);

const jar = new THREE.Group();
scene.add(jar);

const bodyGeo = new THREE.CylinderGeometry(1.05, 1.12, 2.55, 56, 1, true);
const bodyMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a0a0a,
  metalness: 0.25,
  roughness: 0.55,
  clearcoat: 0.2,
  clearcoatRoughness: 0.35,
});
const body = new THREE.Mesh(bodyGeo, bodyMat);
body.position.y = 0.05;
jar.add(body);

const capGeo = new THREE.CylinderGeometry(1.02, 1.02, 0.38, 56);
const capMat = new THREE.MeshPhysicalMaterial({
  color: 0x0b0b0b,
  metalness: 0.2,
  roughness: 0.45,
  clearcoat: 0.35,
  clearcoatRoughness: 0.28,
});
const cap = new THREE.Mesh(capGeo, capMat);
cap.position.y = 1.43;
jar.add(cap);

const lipGeo = new THREE.TorusGeometry(1.02, 0.03, 12, 80);
const lipMat = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.4, roughness: 0.35 });
const lip = new THREE.Mesh(lipGeo, lipMat);
lip.rotation.x = Math.PI / 2;
lip.position.y = 1.23;
jar.add(lip);

function makeLabelTexture(lines, accent) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0c0c0c";
  ctx.fillRect(0, 0, c.width, c.height);

  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, "rgba(255,255,255,.03)");
  g.addColorStop(0.5, "rgba(255,255,255,.00)");
  g.addColorStop(1, "rgba(255,255,255,.06)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = "rgba(255,255,255,.08)";
  ctx.fillRect(120, 96, c.width - 240, 2);
  ctx.fillRect(120, c.height - 120, c.width - 240, 2);

  ctx.font = "700 84px Space Grotesk";
  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.textAlign = "left";
  ctx.fillText(lines[0], 128, 210);

  ctx.font = "600 54px Space Grotesk";
  ctx.fillStyle = accent;
  ctx.fillText(lines[1], 128, 286);

  ctx.font = "500 22px Inter";
  ctx.fillStyle = "rgba(255,255,255,.62)";
  ctx.fillText("PROTEIN POWDER / DAILY SUPPORT", 128, 340);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

const labelGeo = new THREE.CylinderGeometry(1.13, 1.08, 1.2, 72, 1, true);
const labelMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  metalness: 0.1,
  roughness: 0.25,
  transmission: 0.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.15,
  emissive: 0x000000,
  emissiveIntensity: 0.0,
  map: makeLabelTexture(flavors.lime.label, flavors.lime.glow),
});
const label = new THREE.Mesh(labelGeo, labelMat);
label.position.y = 0.05;
jar.add(label);

const coreGlowGeo = new THREE.SphereGeometry(0.62, 36, 26);
const coreGlowMat = new THREE.MeshBasicMaterial({ color: state.glow, transparent: true, opacity: 0.18 });
const coreGlow = new THREE.Mesh(coreGlowGeo, coreGlowMat);
coreGlow.position.y = 0.05;
jar.add(coreGlow);

jar.rotation.y = -0.35;
jar.position.y = -0.1;

const particleCount = prefersReduced
  ? 400
  : isSmallMobile
  ? 500
  : isMobile
  ? 800
  : 1800;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(particleCount * 3);
const pSeed = new Float32Array(particleCount);
for (let i = 0; i < particleCount; i++) {
  const r = 1.6 + Math.random() * 2.4;
  const t = Math.random() * Math.PI * 2;
  const y = (Math.random() - 0.5) * 2.6;
  pPos[i * 3 + 0] = Math.cos(t) * r;
  pPos[i * 3 + 1] = y;
  pPos[i * 3 + 2] = Math.sin(t) * r;
  pSeed[i] = Math.random();
}
pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute("aSeed", new THREE.BufferAttribute(pSeed, 1));

const pMat = new THREE.PointsMaterial({
  size: 0.022,
  color: state.glow,
  transparent: true,
  opacity: 0.62,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

const clock = new THREE.Clock();

let glassPreviewEl = null;
const glassPreviewImgData = {
  lime: { prompt: "Product preview of matte black chocolate protein jar with green accent, studio light, dark background, realistic, no text, no watermark", size: "landscape_4_3" },
  vanilla: { prompt: "Product preview of vanilla cream protein jar with soft light accents, dark studio background, realistic, no text, no watermark", size: "landscape_4_3" },
  cocoa: { prompt: "Product preview of soft green plant protein jar, botanical subtle detail, dark background, realistic, no text, no watermark", size: "landscape_4_3" },
};

function setFlavor(key) {
  const f = flavors[key] || flavors.lime;
  state.flavor = key;
  state.glow.set(f.glow);
  state.glow2.set(f.glow2);
  rim.color.set(f.glow);
  pMat.color.set(f.glow);
  coreGlowMat.color.set(f.glow);
  labelMat.map?.dispose?.();
  labelMat.map = makeLabelTexture(f.label, f.glow);
  labelMat.needsUpdate = true;
  $("#glowName").textContent = f.name;

  if (glassPreviewEl && glassPreviewImgData[key]) {
    glassPreviewEl.style.backgroundImage = `url("${imgUrl(glassPreviewImgData[key].prompt, glassPreviewImgData[key].size)}")`;
  }

  gsap.to(coreGlowMat, { opacity: 0.24, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
}

$$(".chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const f = btn.getAttribute("data-flavor");
    $$(".chip").forEach((b) => b.classList.toggle("chip--active", b === btn));
    setFlavor(f);
  });
});

$$(".pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    const f = btn.getAttribute("data-flavor");
    setFlavor(f);
    $$(".chip").forEach((b) => b.classList.toggle("chip--active", b.getAttribute("data-flavor") === f));
  });
});

const IMG_BASE = "https://coresg-normal.trae.ai/api/ide/v1/text_to_image";
function imgUrl(prompt, image_size) {
  const p = encodeURIComponent(prompt);
  return `${IMG_BASE}?prompt=${p}&image_size=${image_size}`;
}

function el(tag, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
}

function inr(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

function hydrateDemo() {
  const slideImgs = {
    whey: {
      size: "portrait_4_3",
      prompt: "Cinematic product photo of matte black whey protein jar with subtle green rim light, dark moody studio background, soft spotlight, realistic 3d render style, no readable text, no watermark",
    },
    plant: {
      size: "portrait_4_3",
      prompt: "Cinematic product photo of soft matte green plant protein jar, botanical subtle accents, dark studio background, natural soft light, realistic, no readable text, no watermark",
    },
    multi: {
      size: "portrait_4_3",
      prompt: "Cinematic product photo of clean white multivitamin bottle with subtle green accent line, spilled tablets arranged around, dark stone surface, soft studio light, realistic, no readable text, no watermark",
    },
    pre: {
      size: "portrait_4_3",
      prompt: "Cinematic product photo of bright energy pre-workout powder jar with electric green glow, dark background, powder particles in air, dynamic lighting, realistic, no readable text, no watermark",
    },
    fish: {
      size: "portrait_4_3",
      prompt: "Cinematic product photo of amber glass fish oil softgel bottle with golden capsules scattered, dark marble surface, warm soft light, realistic, no readable text, no watermark",
    },
  };

  const proofImgs = {
    label: {
      size: "square_hd",
      prompt: "Close-up product detail shot of clean supplement label with minimal typography and thin green divider line, soft shadows, macro focus, realistic, no readable text, no watermark",
    },
    mix: {
      size: "square_hd",
      prompt: "Product photo of perfectly smooth protein shake in a clear glass shaker, no lumps, light condensation, dark table, soft reflections, realistic, no text, no watermark",
    },
    stars: {
      size: "square_hd",
      prompt: "5 glowing lime green neon stars rating on dark background, soft glow, top down view, scattered subtle product package blur behind, realistic, no text, no watermark",
    },
  };

  const pillImgs = {
    lime: {
      size: "square",
      prompt: "Mini product thumbnail of chocolate whey protein jar top view, matte black with green accent, dark background, square crop, realistic, no text, no watermark",
    },
    vanilla: {
      size: "square",
      prompt: "Mini product thumbnail of vanilla protein jar, soft cream colored lid, subtle dark bottle, square crop, realistic, no text, no watermark",
    },
    cocoa: {
      size: "square",
      prompt: "Mini product thumbnail of plant protein jar, soft green matte finish, botanical leaf accent, square crop, realistic, no text, no watermark",
    },
  };

  const demo = {
    products: [
      {
        name: "Whey Protein (Chocolate)",
        tag: "Best Seller",
        size: "1kg / 30 servings",
        price: 2499,
        oldPrice: 2999,
        rating: "4.7",
        button: "Add to Cart",
        flavor: "lime",
        prompt:
          "Product photo of matte black whey protein jar with simple green accent label, chocolate flavor, on dark background, soft shadow, realistic, clean packaging, no text, no watermark",
        imgSize: "portrait_4_3",
      },
      {
        name: "Whey Protein (Vanilla)",
        tag: "Family Pack",
        size: "2kg / 60 servings",
        price: 4399,
        oldPrice: 4999,
        rating: "4.6",
        button: "Add to Cart",
        flavor: "vanilla",
        prompt:
          "Product photo of matte black and light vanilla cream protein jar, simple modern label, dark studio background, soft light, realistic, no readable text, no watermark",
        imgSize: "portrait_4_3",
      },
      {
        name: "Plant Protein",
        tag: "Vegan",
        size: "1kg / 30 servings",
        price: 2799,
        oldPrice: 3299,
        rating: "4.5",
        button: "Add to Cart",
        flavor: "cocoa",
        prompt:
          "Product photo of plant protein powder jar with soft green plant accent label, matte finish, dark background, realistic, clean and simple, no text, no watermark",
        imgSize: "portrait_4_3",
      },
      {
        name: "Multivitamin Tablets",
        tag: "Daily Use",
        size: "60 tablets",
        price: 799,
        oldPrice: 999,
        rating: "4.5",
        button: "Add to Cart",
        flavor: "lime",
        prompt:
          "Product photo of a simple white supplement bottle with multivitamin tablets and green accent, dark table background, realistic, clean, no readable text, no watermark",
        imgSize: "portrait_4_3",
      },
      {
        name: "Fish Oil Omega-3",
        tag: "Bones & Heart",
        size: "100 softgels",
        price: 1199,
        oldPrice: 1499,
        rating: "4.4",
        button: "Add to Cart",
        flavor: "vanilla",
        prompt:
          "Product photo of fish oil softgel bottle with simple label and soft yellow-gold accent, dark studio background, realistic, no text, no watermark",
        imgSize: "portrait_4_3",
      },
      {
        name: "Pre-Workout (Green Apple)",
        tag: "Energy",
        size: "250g / 30 scoops",
        price: 1599,
        oldPrice: 1999,
        rating: "4.3",
        button: "Add to Cart",
        flavor: "lime",
        prompt:
          "Product photo of a pre-workout powder jar with bright green simple label, matte bottle, dark background, realistic, no text, no watermark",
        imgSize: "portrait_4_3",
      },
    ],
    gallery: [
      {
        title: "Protein Jar (Studio)",
        tag: "Packaging",
        variant: "wide",
        size: "landscape_16_9",
        prompt:
          "Product photo, matte black protein jar with simple green accent, on dark stone surface, soft studio light, realistic, high detail, no text, no watermark",
      },
      {
        title: "Powder Scoop",
        tag: "Texture",
        variant: "tall",
        size: "portrait_4_3",
        prompt:
          "Macro photo of protein powder in a scoop, dark background, soft lighting, realistic, fine powder texture, no text, no watermark",
      },
      {
        title: "Shake Glass",
        tag: "Mixability",
        variant: "mid",
        size: "landscape_4_3",
        prompt:
          "Simple product photo of a cold protein shake in a glass with light condensation, dark background, soft reflections, realistic, no text, no watermark",
      },
      {
        title: "Gym Lifestyle",
        tag: "Daily Use",
        variant: "mid",
        size: "landscape_16_9",
        prompt:
          "Simple lifestyle photo, gym setting, person placing a supplement bottle on a bench, soft natural light, realistic, no readable logo text, no watermark",
      },
      {
        title: "Packaging Detail",
        tag: "Simple Design",
        variant: "small",
        size: "portrait_16_9",
        prompt:
          "Close-up photo of matte black packaging with clean edges and a thin green line, soft shadow, realistic, no text, no watermark",
      },
      {
        title: "Vitamin Bottle",
        tag: "Health",
        variant: "small",
        size: "portrait_16_9",
        prompt:
          "Product photo of a simple white vitamin bottle with green accent, on a dark surface, soft light, realistic, no text, no watermark",
      },
    ],
    film: [
      {
        size: "landscape_4_3",
        prompt:
          "Studio photo, simple matte black protein jar, green small accent, dark background, soft light, realistic, no text, no watermark",
      },
      {
        size: "landscape_4_3",
        prompt:
          "Macro photo of protein powder in a small pile, dark background, realistic texture, no text, no watermark",
      },
      {
        size: "landscape_4_3",
        prompt:
          "Product photo of a simple gym shaker bottle with cold sweat, dark background, soft reflections, realistic, no text, no watermark",
      },
      {
        size: "landscape_4_3",
        prompt:
          "Close-up of a bottle cap and jar, matte black, soft green edge glow, realistic product detail, no text, no watermark",
      },
      {
        size: "landscape_4_3",
        prompt:
          "Simple product photo of multivitamin and fish oil bottles on a dark table, realistic, soft light, no text, no watermark",
      },
    ],
    reviewsA: [
      "“Good taste. No lumps.”",
      "“Simple label. Easy to buy.”",
      "“Taking it since 3 months.”",
      "“Delivery was on time.”",
      "“Family likes vanilla.”",
      "“Plant protein is smooth.”",
    ],
    reviewsB: [
      "“No heavy stomach feel.”",
      "“Good price for 2kg.”",
      "“Fish oil is easy to swallow.”",
      "“Multivitamin daily use.”",
      "“Pre-workout is mild and clean.”",
      "“Rating 4.7 is real feel.”",
    ],
    facts: {
      serving: "Serving size 1 scoop (32g)",
      minis: [
        { n: "25", l: "Protein (g)" },
        { n: "2", l: "Sugar (g)" },
        { n: "110", l: "Calories" },
      ],
      rows: [
        { k: "Protein", v: "25g" },
        { k: "Carbs", v: "3g" },
        { k: "Fat", v: "1.5g" },
        { k: "Salt", v: "120mg" },
        { k: "Daily energy", v: "Easy" },
      ],
      ingredients: ["Whey protein", "Plant protein (for vegan)", "Simple flavors", "Vitamins (as per pack)", "Good taste (demo)"],
      compare: [
        { metric: "Protein per scoop", nx: "25g", typical: "18–22g" },
        { metric: "Sugar", nx: "2g", typical: "4–8g" },
        { metric: "Mix in water", nx: "Easy", typical: "Sometimes lumpy" },
        { metric: "Label reading", nx: "Simple", typical: "Hard" },
      ],
    },
    cart: [
      {
        name: "Whey Protein (Chocolate)",
        size: "1kg / 30 servings",
        price: 2499,
        qty: 1,
        prompt:
          "Product photo of matte black whey protein jar with green simple label, chocolate, dark background, realistic, no text, no watermark",
        imgSize: "square_hd",
      },
      {
        name: "Multivitamin Tablets",
        size: "60 tablets",
        price: 799,
        qty: 2,
        prompt:
          "Product photo of a simple white multivitamin bottle with green accent, dark background, realistic, no text, no watermark",
        imgSize: "square_hd",
      },
      {
        name: "Fish Oil Omega-3",
        size: "100 softgels",
        price: 1199,
        qty: 1,
        prompt:
          "Product photo of fish oil softgel bottle with simple label, dark background, realistic, no text, no watermark",
        imgSize: "square_hd",
      },
    ],
  };

  $$(".slide").forEach((s) => {
    const key = s.getAttribute("data-slide");
    const cfg = slideImgs[key];
    const bg = $(".slide__bg", s);
    if (bg && cfg) bg.style.backgroundImage = `url("${imgUrl(cfg.prompt, cfg.size)}")`;
  });

  $$(".panel").forEach((p) => {
    const key = p.getAttribute("data-proof");
    const cfg = proofImgs[key];
    const img = $(".panel__img", p);
    if (img && cfg) img.style.backgroundImage = `url("${imgUrl(cfg.prompt, cfg.size)}")`;
  });

  $$(".pill").forEach((p) => {
    const key = p.getAttribute("data-flavor");
    const cfg = pillImgs[key];
    const thumb = $(".pill__thumb", p);
    if (thumb && cfg) thumb.style.backgroundImage = `url("${imgUrl(cfg.prompt, cfg.size)}")`;
  });

  glassPreviewEl = $("#glassPreview");
  if (glassPreviewEl) {
    glassPreviewEl.style.backgroundImage = `url("${imgUrl(glassPreviewImgData.lime.prompt, glassPreviewImgData.lime.size)}")`;
  }

  const shopGrid = $("#shopGrid");
  if (shopGrid) {
    shopGrid.innerHTML = "";
    demo.products.forEach((p) => {
      const card = el("article", "productCard");
      card.setAttribute("data-cursor", "ADD");

      const media = el("div", "productCard__media");
      const badge = el("div", "productCard__badge");
      badge.textContent = p.tag;
      const img = el("img", "productCard__img");
      img.alt = p.name;
      img.loading = "lazy";
      img.decoding = "async";
      img.src = imgUrl(p.prompt, p.imgSize);
      media.appendChild(badge);
      media.appendChild(img);

      const body = el("div", "productCard__body");
      const name = el("div", "productCard__name");
      name.textContent = p.name;
      const size = el("div", "productCard__size");
      size.textContent = p.size;
      const row = el("div", "productCard__row");
      const price = el("div", "productCard__price");
      price.textContent = inr(p.price);
      const oldPrice = el("div", "productCard__old");
      oldPrice.textContent = inr(p.oldPrice);
      const rate = el("div", "productCard__rating");
      rate.innerHTML = `<span class="star">★</span> ${p.rating}`;
      row.appendChild(price);
      row.appendChild(oldPrice);
      row.appendChild(rate);
      const btn = el("button", "btn btn--primary productCard__btn");
      btn.setAttribute("data-flavor", p.flavor);
      btn.type = "button";
      btn.textContent = p.button;
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-flavor") || "lime";
        $$(".chip").forEach((b) => b.classList.toggle("chip--active", b.getAttribute("data-flavor") === f));
        setFlavor(f);
      });

      body.appendChild(name);
      body.appendChild(size);
      body.appendChild(row);
      body.appendChild(btn);
      card.appendChild(media);
      card.appendChild(body);
      shopGrid.appendChild(card);
    });
  }

  const galleryGrid = $("#galleryGrid");
  if (galleryGrid) {
    galleryGrid.innerHTML = "";
    demo.gallery.forEach((g) => {
      const card = el("article", `galleryCard galleryCard--${g.variant}`);
      card.setAttribute("data-cursor", "VIEW");
      const img = el("img", "galleryCard__img");
      img.alt = g.title;
      img.loading = "lazy";
      img.decoding = "async";
      img.src = imgUrl(g.prompt, g.size);
      const meta = el("div", "galleryCard__meta");
      const title = el("div", "galleryCard__title");
      title.textContent = g.title;
      const tag = el("div", "galleryCard__tag");
      tag.textContent = g.tag;
      meta.appendChild(title);
      meta.appendChild(tag);
      card.appendChild(img);
      card.appendChild(meta);
      galleryGrid.appendChild(card);
    });
  }

  const filmTrack = $("#filmTrack");
  if (filmTrack) {
    filmTrack.innerHTML = "";
    const frames = [...demo.film, ...demo.film, ...demo.film];
    frames.forEach((f) => {
      const frame = el("div", "film__frame");
      const img = el("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.src = imgUrl(f.prompt, f.size);
      frame.appendChild(img);
      filmTrack.appendChild(frame);
    });
  }

  const reviewsRowA = $("#reviewsRowA");
  const reviewsRowB = $("#reviewsRowB");
  if (reviewsRowA && reviewsRowB) {
    const fillRow = (row, items) => {
      row.innerHTML = "";
      const list = [...items, ...items, ...items];
      list.forEach((t) => {
        const r = el("div", "review");
        r.textContent = t;
        row.appendChild(r);
      });
    };
    fillRow(reviewsRowA, demo.reviewsA);
    fillRow(reviewsRowB, demo.reviewsB);
  }

  const factsMini = $("#factsMini");
  if (factsMini) {
    factsMini.innerHTML = "";
    demo.facts.minis.forEach((m) => {
      const card = el("div", "miniStat");
      const n = el("div", "miniStat__num");
      const l = el("div", "miniStat__label");
      n.textContent = m.n;
      l.textContent = m.l;
      card.appendChild(n);
      card.appendChild(l);
      factsMini.appendChild(card);
    });
  }

  const factsCard = $("#factsCard");
  if (factsCard) {
    factsCard.innerHTML = "";

    const head = el("div", "factCard__head");
    const title = el("div", "factCard__title");
    title.textContent = "Nutrition Table (Demo)";
    const serving = el("div", "factCard__serving");
    serving.textContent = demo.facts.serving;
    head.appendChild(title);
    head.appendChild(serving);

    const table = el("div", "factTable");
    demo.facts.rows.forEach((r) => {
      const row = el("div", "factRow");
      const k = el("span", "factRow__k");
      const v = el("span", "factRow__v");
      k.textContent = r.k;
      v.textContent = r.v;
      row.appendChild(k);
      row.appendChild(v);
      table.appendChild(row);
    });

    const split = el("div", "factSplit");
    const ingTitle = el("div", "factCard__title");
    ingTitle.textContent = "Simple Ingredients (Demo)";
    const pills = el("div", "pillList");
    demo.facts.ingredients.forEach((t) => {
      const p = el("div", "pillTag");
      p.textContent = t;
      pills.appendChild(p);
    });
    split.appendChild(ingTitle);
    split.appendChild(pills);

    const compare = el("div", "compare");
    const headRow = el("div", "compare__row compare__row--head");
    ["Point", "Care Union", "Other Brands"].forEach((t) => {
      const s = el("span");
      s.textContent = t;
      headRow.appendChild(s);
    });
    compare.appendChild(headRow);
    demo.facts.compare.forEach((c) => {
      const r = el("div", "compare__row");
      const m = el("span");
      const nx = el("span");
      const tp = el("span");
      m.textContent = c.metric;
      nx.textContent = c.nx;
      tp.textContent = c.typical;
      r.appendChild(m);
      r.appendChild(nx);
      r.appendChild(tp);
      compare.appendChild(r);
    });

    factsCard.appendChild(head);
    factsCard.appendChild(table);
    factsCard.appendChild(split);
    factsCard.appendChild(compare);
  }

  const cartItems = $("#cartItems");
  const cartSummary = $("#cartSummary");
  const checkoutBill = $("#checkoutBill");

  if (cartItems) {
    cartItems.innerHTML = "";
    let subtotal = 0;
    demo.cart.forEach((c) => {
      const row = el("div", "cartRow");
      const thumb = el("div", "cartRow__thumb");
      const img = el("img");
      img.alt = c.name;
      img.loading = "lazy";
      img.decoding = "async";
      img.src = imgUrl(c.prompt, c.imgSize);
      thumb.appendChild(img);

      const info = el("div", "cartRow__info");
      const name = el("div", "cartRow__name");
      name.textContent = c.name;
      const size = el("div", "cartRow__size");
      size.textContent = c.size;
      info.appendChild(name);
      info.appendChild(size);

      const qty = el("div", "cartRow__qty");
      qty.textContent = `Qty: ${c.qty}`;

      const price = el("div", "cartRow__price");
      const itemTotal = c.price * c.qty;
      price.textContent = inr(itemTotal);
      subtotal += itemTotal;

      row.appendChild(thumb);
      row.appendChild(info);
      row.appendChild(qty);
      row.appendChild(price);
      cartItems.appendChild(row);
    });

    const delivery = 0;
    const total = subtotal + delivery;

    if (cartSummary) {
      cartSummary.innerHTML = "";
      const box = el("div", "summaryBox");
      const title = el("div", "summaryBox__title");
      title.textContent = "Order Summary (Demo)";
      const row1 = el("div", "summaryBox__row");
      row1.innerHTML = `<span>Products Total</span><span>${inr(subtotal)}</span>`;
      const row2 = el("div", "summaryBox__row");
      row2.innerHTML = `<span>Delivery</span><span>${inr(delivery)}</span>`;
      const totalRow = el("div", "summaryBox__row summaryBox__row--total");
      totalRow.innerHTML = `<span>Total</span><span>${inr(total)}</span>`;
      const note = el("div", "summaryBox__note");
      note.textContent = "All prices are demo. No real checkout.";
      box.appendChild(title);
      box.appendChild(row1);
      box.appendChild(row2);
      box.appendChild(totalRow);
      box.appendChild(note);
      cartSummary.appendChild(box);
    }

    if (checkoutBill) {
      checkoutBill.innerHTML = "";
      const bill = el("div", "billBox");
      const head = el("div", "billBox__head");
      head.textContent = "Your Order Total (Demo)";
      const list = el("div", "billBox__list");
      demo.cart.forEach((c) => {
        const r = el("div", "billBox__row");
        r.innerHTML = `<span>${c.name} × ${c.qty}</span><span>${inr(c.price * c.qty)}</span>`;
        list.appendChild(r);
      });
      const row1 = el("div", "billBox__row billBox__row--muted");
      row1.innerHTML = `<span>Subtotal</span><span>${inr(subtotal)}</span>`;
      const row2 = el("div", "billBox__row billBox__row--muted");
      row2.innerHTML = `<span>Delivery</span><span>${inr(delivery)}</span>`;
      const row3 = el("div", "billBox__row billBox__row--total");
      row3.innerHTML = `<span>Total</span><span>${inr(total)}</span>`;
      const note = el("div", "billBox__note");
      note.textContent = "This is only a design demo. Bank card image is not shown.";
      bill.appendChild(head);
      bill.appendChild(list);
      bill.appendChild(row1);
      bill.appendChild(row2);
      bill.appendChild(row3);
      bill.appendChild(note);
      checkoutBill.appendChild(bill);
    }
  }

  if (finePointer) {
    bindParallax("button,.pill,.chip,.panel,.galleryCard,.miniStat,.factCard,.productCard,.summaryBox,.billBox,.factCard,.cartRow");
  }
}

hydrateDemo();

const revealTargets = $$(
  ".h1,.h2,.chapter__num,.chapter__title,.kicker,.sub,.meta__item,.pill,.panel,.glassCard,.review,.badge,.galleryCard,.miniStat,.factCard,.pillTag,.compare__row,.productCard,.cartRow,.summaryBox,.billBox,.formBlock,.option,.field,.footer__col,.footer__brand,.footer__text,.footer__fine,.shop__tabs,.tab"
);
revealTargets.forEach((el) => {
  el.style.willChange = "transform,filter,opacity,clip-path";
  el.style.clipPath = "inset(0 0 100% 0)";
  gsap.set(el, { y: 18, opacity: 0, filter: "blur(10px)" });
});

function reveal(el, delay = 0) {
  gsap.to(el, {
    clipPath: "inset(0 0 0% 0)",
    y: 0,
    opacity: 1,
    filter: "blur(0px)",
    duration: 1.0,
    ease: "power3.out",
    delay,
    overwrite: true,
  });
}

revealTargets.forEach((el) => {
  ScrollTrigger.create({
    trigger: el,
    start: "top 88%",
    onEnter: () => reveal(el, 0),
    onEnterBack: () => reveal(el, 0),
  });
});

$$(".galleryCard, .productCard").forEach((card) => {
  const img = $(".galleryCard__img, .productCard__img", card);
  if (!img) return;
  gsap.to(img, {
    scale: 1.12,
    ease: "none",
    scrollTrigger: {
      trigger: card,
      start: "top bottom",
      end: "bottom top",
      scrub: 0.9,
    },
  });
});

const hTrack = $(".hScroll__track");
let hWidth = 0;
function updateH() {
  hWidth = hTrack.scrollWidth - window.innerWidth;
}
updateH();
ScrollTrigger.addEventListener("refreshInit", updateH);

gsap.to(hTrack, {
  x: () => -hWidth,
  ease: "none",
  scrollTrigger: {
    trigger: ".hScroll",
    start: "top top",
    end: () => `+=${Math.max(1200, hTrack.scrollWidth)}`,
    scrub: 1,
    pin: ".hScroll__pin",
    anticipatePin: 1,
  },
});

gsap.to(state, {
  scroll: 1,
  ease: "none",
  scrollTrigger: {
    trigger: ".page",
    start: "top top",
    end: "bottom bottom",
    scrub: 0.8,
  },
});

ScrollTrigger.create({
  trigger: "[data-scene='shatter']",
  start: "top 70%",
  end: "bottom 40%",
  scrub: 1,
  onUpdate: (self) => {
    state.burst = self.progress;
  },
});

function resize() {
  state.size.w = window.innerWidth;
  state.size.h = window.innerHeight;
  camera.aspect = state.size.w / state.size.h;
  camera.updateProjectionMatrix();
  const w = window.innerWidth;
  const pr = w < 480 ? Math.min(window.devicePixelRatio, 1.5) : w < 768 ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(state.size.w, state.size.h, false);
  updateH();
  ScrollTrigger.refresh();
}
window.addEventListener("resize", resize, { passive: true });

function tick() {
  const t = clock.getElapsedTime();

  const heroBias = 1 - Math.min(Math.max((window.scrollY || 0) / (window.innerHeight || 1), 0), 1);
  const px = state.pointer.x;
  const py = state.pointer.y;

  jar.rotation.y = -0.35 + px * 0.22 + t * 0.08;
  jar.rotation.x = py * 0.08;

  const burst = state.burst;
  const s = 1 - burst * 0.32;
  jar.scale.setScalar(s);
  coreGlow.scale.setScalar(1 + burst * 0.35 + Math.sin(t * 2.2) * 0.03);

  camera.position.z = 6.2 - state.scroll * 1.25 - burst * 0.9;
  camera.position.y = 0.1 + Math.sin(t * 0.35) * 0.02;
  camera.lookAt(0, 0.05, 0);

  const pos = pGeo.attributes.position.array;
  const seed = pGeo.attributes.aSeed.array;
  const spread = 1 + burst * 2.1;
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    const wob = Math.sin(t * (0.8 + seed[i] * 1.8) + seed[i] * 6.2) * 0.06;
    pos[i3 + 0] = (pPos[i3 + 0] + wob) * spread;
    pos[i3 + 1] = (pPos[i3 + 1] + Math.cos(t * 0.7 + seed[i] * 9.0) * 0.05) * (1 + burst * 0.45);
    pos[i3 + 2] = (pPos[i3 + 2] + wob) * spread;
  }
  pGeo.attributes.position.needsUpdate = true;

  particles.rotation.y = t * 0.08 + burst * 0.6;
  particles.rotation.x = -t * 0.04;
  particles.position.y = -0.05;

  const fogNear = 2.2 - burst * 0.6;
  const fogFar = 11.5 - burst * 1.8;
  scene.fog.near = fogNear;
  scene.fog.far = fogFar;

  const glowPulse = 0.12 + Math.sin(t * 1.2) * 0.04 + heroBias * 0.05;
  coreGlowMat.opacity = prefersReduced ? 0.12 : glowPulse;

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

function runLoader() {
  const obj = { v: 0 };
  gsap.to(obj, {
    v: 100,
    duration: prefersReduced ? 0.6 : 1.25,
    ease: "power2.out",
    onUpdate: () => {
      const v = Math.round(obj.v);
      pctEl.textContent = String(v);
      loaderBar.style.width = `${v}%`;
    },
    onComplete: () => {
      gsap.to(loader, { opacity: 0, duration: 0.7, ease: "power2.out", onComplete: () => (loader.style.display = "none") });
      ScrollTrigger.refresh();
      tick();
    },
  });
}

setFlavor("lime");
runLoader();
