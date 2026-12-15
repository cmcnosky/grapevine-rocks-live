(() => {
  "use strict";

  // Curves use evenly spaced sRGB input values. The channel offsets taper to zero
  // at black and white to keep the ends of the tonal range neutral.
  // Restore the natural color without changing the matched portrait crops.
  const treatments = {
    daylight: { curve: [0, .115, .249, .388, .524, .653, .776, .885, 1], clarity: .13, detail: .46 },
    soft: { curve: [0, .113, .252, .400, .547, .678, .796, .895, 1], clarity: .17, detail: .64 },
    stage: { curve: [0, .148, .294, .429, .552, .673, .784, .890, 1], clarity: .13, detail: .45 },
    bright: { curve: [0, .120, .253, .390, .520, .644, .758, .872, .996], clarity: .12, detail: .38 },
    texture: { curve: [0, .129, .268, .402, .534, .659, .777, .887, 1], clarity: .11, detail: .25 },
    interior: { curve: [0, .144, .282, .420, .550, .674, .786, .893, 1], clarity: .15, detail: .38 },
    dusk: { curve: [0, .126, .276, .426, .566, .694, .806, .909, 1], warmth: [.023, .002, -.027], clarity: .16, detail: .65 },
    "grl-bar": {
      curve: [0, .134, .255, .375, .497, .628, .750, .874, .982],
      matrix: [
        .91, .067, .018, 0, 0,
        .031, .959, .014, 0, 0,
        .040, .057, .913, 0, 0,
        0, 0, 0, 1, 0
      ], clarity: .10, detail: .52
    },
    // Source-specific finishing for the vertical GRL social captures. These
    // treatments recover useful edge detail while keeping faces believable.
    "host-neutral": {
      curve: [0, .105, .235, .372, .508, .640, .765, .882, 1],
      matrix: [
        .76, .19, .02, 0, 0,
        .06, .92, .02, 0, 0,
        .06, .20, .77, 0, 0,
        0, 0, 0, 1, 0
      ], clarity: .12, detail: .55
    },
    "host-stage-neutral": {
      curve: [0, .103, .232, .370, .507, .642, .768, .884, 1],
      matrix: [
        .68, .22, .02, 0, 0,
        .07, .91, .02, 0, 0,
        .06, .20, .84, 0, 0,
        0, 0, 0, 1, 0
      ], clarity: .12, detail: .55
    },
    "portrait-neutral": {
      curve: [0, .108, .239, .378, .518, .654, .778, .888, 1],
      matrix: [
        .78, .08, .02, 0, 0,
        .03, .95, .02, 0, 0,
        .03, .11, .99, 0, 0,
        0, 0, 0, 1, 0
      ], clarity: .08, detail: .46
    },
    "portrait-stage-neutral": {
      curve: [0, .105, .236, .376, .516, .652, .777, .888, 1],
      matrix: [
        .75, .08, .02, 0, 0,
        .03, .96, .02, 0, 0,
        .03, .12, 1.00, 0, 0,
        0, 0, 0, 1, 0
      ], clarity: .08, detail: .46
    },
    "dim-stage": {
      curve: [0, .29, .49, .64, .75, .83, .9, .96, 1],
      clarity: .09, detail: .35
    },
    "stage-clear": {
      curve: [0, .118, .263, .405, .535, .660, .780, .891, 1],
      clarity: .14, detail: .58
    },
    "night-clear": {
      curve: [0, .092, .220, .362, .515, .666, .798, .908, 1],
      clarity: .15, detail: .67
    },
    // Keep the catalog's existing per-photo grades for varied lighting. Only
    // performer photos get the added midtone definition and color balance.
    "band-daylight": {curve:[0,.104,.245,.393,.536,.668,.785,.894,1], clarity:.15, detail:.58},
    "band-soft": {curve:[0,.104,.249,.405,.556,.692,.81,.909,1], clarity:.19, detail:.74},
    "band-bright": {curve:[0,.111,.248,.391,.526,.652,.762,.878,.992], clarity:.15, detail:.48},
    "band-texture": {curve:[0,.114,.260,.409,.547,.674,.793,.897,1], clarity:.13, detail:.41},
    artwork: { clarity: 0, detail: .23 }
  };
  const svgNS = "http://www.w3.org/2000/svg";

  function svgElement(parent, name, attributes) {
    const element = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    parent.append(element);
    return element;
  }

  function unsharp(filter, input, name, radius, amount) {
    svgElement(filter, "feGaussianBlur", {
      in: input, stdDeviation: radius, edgeMode: "duplicate", result: name + "-blur"
    });
    // Blurs include partial coverage at the frame. Compare straight RGB values
    // there so the sharpening pass does not brighten the image perimeter.
    const comparison = svgElement(filter, "feComponentTransfer", {
      in: name + "-blur", result: name + "-comparison"
    });
    svgElement(comparison, "feFuncA", {type: "linear", slope: 0, intercept: 1});
    svgElement(filter, "feComposite", {
      in: input, in2: name + "-comparison", operator: "arithmetic",
      k2: 1 + amount, k3: -amount, result: name
    });
  }

  const svg = svgElement(document.body, "svg", {
    width: 0, height: 0, class: "photo-filter-defs", "aria-hidden": "true", focusable: "false"
  });
  const defs = svgElement(svg, "defs", {});
  for (const [name, settings] of Object.entries(treatments)) {
    const filter = svgElement(defs, "filter", {
      id: "photo-finish-" + name, x: "0%", y: "0%", width: "100%", height: "100%",
      "color-interpolation-filters": "sRGB"
    });
    let input = "SourceGraphic";
    if (settings.matrix) {
      svgElement(filter, "feColorMatrix", {
        in: input, type: "matrix", values: settings.matrix.join(" "), result: "balanced"
      });
      input = "balanced";
    }
    if (settings.curve) {
      const transfer = svgElement(filter, "feComponentTransfer", {in: input, result: "tone"});
      ["R", "G", "B"].forEach((channel, index) => {
        const offset = settings.warmth?.[index] || 0;
        const table = settings.curve.map((value, step, curve) => {
          const x = step / (curve.length - 1);
          return (value + offset * 4 * x * (1 - x)).toFixed(4);
        });
        svgElement(transfer, "feFunc" + channel, {type: "table", tableValues: table.join(" ")});
      });
      input = "tone";
    }
    const base = input;
    if (settings.clarity) {
      unsharp(filter, input, "local-contrast", 3.2, settings.clarity);
      input = "local-contrast";
    }
    unsharp(filter, input, "edge-detail", .78, settings.detail);
    if (settings.curve) {
      // Feather sharpening out of deep shadows and specular highlights. A bright
      // window, a black stage curtain and the center of a face need different amounts.
      svgElement(filter, "feColorMatrix", {
        in: base, type: "matrix", result: "luminance",
        values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 0"
      });
      const mask = svgElement(filter, "feComponentTransfer", {in: "luminance", result: "detail-mask"});
      svgElement(mask, "feFuncA", {
        type: "table", tableValues: "0 .23 .62 .9 1 1 .84 .43 0"
      });
      svgElement(filter, "feComposite", {
        in: "edge-detail", in2: "detail-mask", operator: "in", result: "protected-detail"
      });
      svgElement(filter, "feComposite", {
        in: "protected-detail", in2: base, operator: "over"
      });
    }
  }

  document.documentElement.classList.add("photo-finish-ready");

  // Native file links also support opening or saving the original photograph.
  // An ordinary Full photo click keeps the on-page color and detail treatment.
  let dialog;
  function showPhoto(link, photo) {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "full-photograph";
      dialog.setAttribute("aria-label", "Full photo");
      dialog.innerHTML = '<div class="full-photograph-bar"><a target="_blank" rel="noreferrer">Open image file</a><form method="dialog"><button autofocus>Close</button></form></div><img alt="" referrerpolicy="no-referrer">';
      document.body.append(dialog);
      dialog.addEventListener("close", () => dialog.querySelector("img").removeAttribute("src"));
      window.addEventListener("hashchange", () => { if (dialog.open) dialog.close(); });
    }
    const image = dialog.querySelector("img");
    image.dataset.photoGrade = photo.dataset.photoGrade;
    image.alt = photo.alt;
    image.src = link.href;
    dialog.querySelector("a").href = link.href;
    dialog.showModal();
  }
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || typeof HTMLDialogElement === "undefined" ||
        typeof HTMLDialogElement.prototype.showModal !== "function") return;
    const link = event.target.closest?.("a.grl-full-photo");
    const photo = link?.closest("figure")?.querySelector("img[data-photo-grade]");
    if (!photo) return;
    event.preventDefault();
    showPhoto(link, photo);
  });
})();
