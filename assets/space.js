(() => {
  "use strict";

  const canvas = document.getElementById("battle");
  const studio = document.body.hasAttribute("data-studio");
  if (studio) {
    document.getElementById("tab-library").remove();
    document.getElementById("library").remove();
    document.getElementById("orbit-art").remove();
    document
      .querySelector("header")
      .after(
        document.getElementById("site-tagline"),
        document.querySelector(".controls"),
      );
  }

  // Every visible mark in the battle is a text character on a fixed grid.
  // Canvas keeps the page light while thousands of those characters move.
  const CRUISERS = [
    [
      "  /##\\                ",
      "[#]::|\\____           ",
      "[#]##|==[+]\\_____     ",
      "[#]##|==|:::|===[O]==>",
      "[#]##|==[+] /-----    ",
      "[#]::|/----           ",
      "  \\##/                ",
    ],
    [
      "  [##]\\____           ",
      "     \\===|\\______    ",
      "[##]===<=[O]========>",
      "     /===|/------     ",
      "  [##]/----           ",
    ],
  ];
  const MOBILE_CRUISERS = [
    ["[#]\\___     ", "[#]==[O]==>", "[#]/----    "],
    ["[##]\\__     ", "   ==[O]==>", "[##]/---    "],
  ];
  const ESCORTS = [
    ["[#]\\_    ", "   [o]==>", "[#]/-    "],
    ["  /--\\   ", "[#]==[o]>", "  \\--/   "],
  ];
  const FIGHTERS = [
    ["#\\    ", " =>O=>", "#/    "],
    [" [=] ", "--o->", " [=] "],
  ];
  const MIRROR = {
    "/": "\\",
    "\\": "/",
    "[": "]",
    "]": "[",
    "<": ">",
    ">": "<",
    "(": ")",
    ")": "(",
  };
  const PALETTE = {
    hull: ["#82c4d6", "#d2a29b"],
    trim: ["#b7e9ef", "#f0d0ad"],
    engine: ["#69d3e2", "#de9c67"],
    shot: ["#91f1c8", "#ff887d"],
    shield: ["#9baceb", "#d79ca9"],
    spark: "#f8d59e",
    debris: "#818795",
  };

  const SIM_SPEED = 0.69;

  class Battle {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: !studio });
      this.paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.visible = true;
      this.frameRequest = null;
      this.lastFrame = 0;
      this.elapsed = 0;
      this.resize();
      this.reset();
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(canvas);
      this.frame = this.frame.bind(this);
      const visibility = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.syncAnimation();
      });
      visibility.observe(canvas);
      this.syncAnimation();
    }

    random() {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }

    resize() {
      const box = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, studio ? 2 : 1.5);
      const width = Math.max(1, box.width);
      const height = Math.max(1, box.height);
      if (this.width === width && this.height === height && this.dpr === dpr)
        return;
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const cellWidth = this.width < 600 ? 4.2 : 4.5;
      const cols = Math.max(62, Math.round(this.width / cellWidth));
      const oldCols = this.cols;
      const oldRows = this.rows;
      this.cols = cols;
      this.cw = this.width / this.cols;
      this.ch = this.cw * 1.55;
      this.rows = Math.max(1, Math.floor(this.height / this.ch));
      this.small = this.width < 600;
      if (!studio) this.paintOrbit();
      if (!this.ships) return;
      if (oldCols !== this.cols || oldRows !== this.rows) this.reset();
      else this.draw();
    }

    reset() {
      this.seed = 74921;
      this.time = 0;
      this.ships = [];
      this.shots = [];
      this.particles = [];
      this.waves = [];
      this.blasts = [];
      this.reserve = [];
      this.lastLaunch = -Infinity;
      this.stars = Array.from(
        { length: Math.floor((this.cols * this.rows) / 23) },
        () => ({
          x: this.random() * this.cols,
          y: this.random() * this.rows,
          glyph: this.random() > 0.965 ? "+" : ".",
          phase: this.random() * 6.28,
          bright: this.random() > 0.74,
        }),
      );
      this.asteroids = Array.from({ length: this.small ? 14 : 32 }, () => ({
        x: this.random(),
        y: this.random() - 0.5,
        speed: 0.0018 + this.random() * 0.004,
        phase: this.random() * 5,
        near: this.random() > 0.72,
      }));
      if (studio) this.makeSky();
      for (let team = 0; team < 2; team++) {
        this.spawn(team, "capital", 0);
        for (let slot = 0; slot < (this.small ? 1 : 2); slot++)
          this.spawn(team, "escort", slot);
        for (let slot = 0; slot < (this.small ? 5 : 10); slot++) {
          if (team && slot < 4)
            this.reserve.push({
              team,
              kind: "fighter",
              slot,
              delay: 0.45 + slot * 0.85,
            });
          else this.spawn(team, "fighter", slot);
        }
      }
      this.draw();
    }

    launchPlanet() {
      const radius = Math.min(
        this.rows * (studio ? 0.206 : 0.076),
        (this.width * 0.133) / this.ch,
      );
      const x = this.cols * (studio ? 0.825 : 0.91);
      const y = this.rows * 0.745;
      const radiusX = (radius * this.ch) / this.cw;
      return {
        x,
        y,
        radius,
        radiusX,
        padX: x - radiusX * 0.6,
        padY: y - radius * 0.62,
      };
    }

    spawn(team, kind, slot, replacement = false) {
      const art =
        kind === "capital"
          ? (this.small ? MOBILE_CRUISERS : CRUISERS)[team]
          : kind === "escort"
            ? ESCORTS[team]
            : FIGHTERS[team];
      const width = Math.max(...art.map((row) => row.length));
      const hp = kind === "capital" ? 170 : kind === "escort" ? 48 : 13;
      const shield = kind === "capital" ? 48 : kind === "escort" ? 13 : 0;
      const planet = this.launchPlanet();
      const launching = replacement && team === 1 && kind === "fighter";
      const entering = replacement && !launching;
      const hx = this.cols * (team ? 0.7 : 0.29);
      const hy = this.rows * (team ? 0.24 : 0.48);
      const ship = {
        team,
        kind,
        slot,
        sprite: art.map((row) => row.padEnd(width)),
        width,
        height: art.length,
        x: launching
          ? planet.padX
          : entering
            ? team
              ? this.cols + width
              : -width
            : hx +
              this.cols *
                (kind === "fighter"
                  ? (this.random() - 0.36) * 0.26
                  : kind === "escort"
                    ? team
                      ? -0.08
                      : 0.08
                    : 0),
        y: launching
          ? planet.padY
          : hy +
            this.rows *
              (kind === "fighter"
                ? (this.random() - 0.5) * 0.36
                : kind === "escort"
                  ? slot
                    ? 0.13
                    : -0.12
                  : 0),
        vx: 0,
        vy: 0,
        speed: 0,
        heading: launching ? -2.05 : team ? Math.PI : 0,
        hp,
        maxHP: hp,
        shield,
        active: true,
        entering,
        age: 0,
        ascent: launching ? [] : null,
        cooldown:
          kind === "capital" ? 0.85 + team * 0.7 : 0.5 + this.random() * 2.2,
        phase: this.random() * Math.PI * 2,
        flash: 0,
        target: null,
        breakUntil: 0,
        courseUntil: 0,
        turnSide: slot % 2 ? 1 : -1,
      };
      if (launching) this.lastLaunch = this.time;
      this.ships.push(ship);
    }

    planetEntry(x, y, endX, endY, padding = 0) {
      const planet = this.launchPlanet();
      return this.ellipseEntry(
        x,
        y,
        endX,
        endY,
        planet.x,
        planet.y,
        planet.radiusX + padding,
        planet.radius + (padding * this.cw) / this.ch,
      );
    }

    ellipseEntry(x, y, endX, endY, cx, cy, rx, ry) {
      const ox = (x - cx) / rx;
      const oy = (y - cy) / ry;
      const dx = (endX - x) / rx;
      const dy = (endY - y) / ry;
      const a = dx * dx + dy * dy;
      const b = ox * dx + oy * dy;
      const c = ox * ox + oy * oy - 1;
      if (c <= 0) return 0;
      const discriminant = b * b - a * c;
      if (!a || discriminant < 0) return Infinity;
      const entry = (-b - Math.sqrt(discriminant)) / a;
      return entry >= 0 && entry <= 1 ? entry : Infinity;
    }

    targetFor(ship) {
      let best = null;
      let bestScore = Infinity;
      const ratio = this.ch / this.cw;
      const fighter = ship.kind === "fighter";
      for (const target of this.ships) {
        if (target.team === ship.team || target.ascent || target.entering)
          continue;
        if (target.x < 0 || target.x >= this.cols) continue;
        const dx = target.x - ship.x;
        const dy = (target.y - ship.y) * ratio;
        const distance = Math.hypot(dx, dy);
        if (
          fighter &&
          dx * Math.cos(ship.heading) + dy * Math.sin(ship.heading) <
            distance * 0.25
        )
          continue;
        if (this.planetEntry(ship.x, ship.y, target.x, target.y) !== Infinity)
          continue;
        const favorite =
          ship.kind === "capital"
            ? "capital"
            : ship.kind === "fighter" && ship.slot % 4 === 3
              ? "escort"
              : "fighter";
        const score = distance * (favorite === target.kind ? 0.62 : 1.3);
        if (score < bestScore) {
          bestScore = score;
          best = target;
        }
      }
      return best;
    }

    fire(ship, target) {
      const heavy = ship.kind === "capital";
      const ratio = this.ch / this.cw;
      const speed = this.cols * (heavy ? 0.43 : 0.62);
      const isFighter = ship.kind === "fighter";
      const nose = isFighter ? 2 : ship.width * 0.39;
      const x =
        ship.x +
        (isFighter ? Math.cos(ship.heading) : ship.team ? -1 : 1) * nose;
      const y =
        ship.y + (isFighter ? (Math.sin(ship.heading) * nose) / ratio : 0);
      let tx = target.x;
      let ty = target.y;
      // Project the target along its current velocity while the bolt is in flight.
      for (let i = 0; i < 3; i++) {
        const time = Math.hypot(tx - x, (ty - y) * ratio) / speed;
        tx = target.x + target.vx * time;
        ty = target.y + target.vy * time;
      }
      const dx = tx - x;
      const dy = (ty - y) * ratio;
      const distance = Math.hypot(dx, dy);
      if (distance < 1 || distance > this.cols * (isFighter ? 0.23 : 0.8))
        return;
      if (
        isFighter &&
        (dx * Math.cos(ship.heading) + dy * Math.sin(ship.heading)) / distance <
          0.68
      )
        return;
      if (this.planetEntry(x, y, tx, ty) !== Infinity) return;
      const vx = (dx / distance) * speed;
      const vy = ((dy / distance) * speed) / ratio;
      const offsets = heavy ? [-1, 1] : [0];
      for (const offset of offsets) {
        this.shots.push({
          x: x - (offset * dy) / distance,
          y: y + (offset * dx) / distance / ratio,
          vx,
          vy,
          age: 0,
          team: ship.team,
          heavy,
          damage: heavy ? 12 : ship.kind === "escort" ? 9 : 4,
        });
      }
      ship.cooldown = heavy
        ? 3.5 + this.random() * 1.1
        : ship.kind === "escort"
          ? 2.5 + this.random() * 1.2
          : 0.68 + this.random() * 0.42;
      ship.flash = heavy ? 0.14 : 0.085;
    }

    advanceShot(shot, dt) {
      shot.age += dt;
      const x = shot.x + shot.vx * dt;
      const y = shot.y + shot.vy * dt;
      let first = null;
      const surface = this.planetEntry(shot.x, shot.y, x, y);
      let earliest = surface;
      // The first solid object along the segment takes the hit.
      for (const target of this.ships) {
        if (target.team === shot.team || target.ascent || target.entering)
          continue;
        const rx = target.width * 0.43 + (target.shield > 0 ? 1.2 : 0.45);
        const ry = target.height * 0.44 + (target.shield > 0 ? 0.8 : 0.3);
        const hit = this.ellipseEntry(
          shot.x,
          shot.y,
          x,
          y,
          target.x,
          target.y,
          rx,
          ry,
        );
        if (hit < earliest) {
          first = target;
          earliest = hit;
        }
      }
      if (earliest !== Infinity) {
        const hitX = shot.x + (x - shot.x) * earliest;
        const hitY = shot.y + (y - shot.y) * earliest;
        if (first) this.impact(shot, first, hitX, hitY);
        else this.burst(hitX, hitY, shot.team, false);
        return false;
      }
      shot.x = x;
      shot.y = y;
      return (
        shot.age < 1.7 && x >= 0 && x < this.cols && y >= 0 && y < this.rows
      );
    }

    burst(x, y, team, big) {
      if (big) this.blasts.push({ x, y, age: 0, team });
      const count = big ? 42 : 7;
      for (let i = 0; i < count; i++) {
        const angle = this.random() * Math.PI * 2;
        const speed = (big ? 3 : 1) + this.random() * (big ? 13 : 7);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.65,
          life: 0.25 + this.random() * (big ? 1.65 : 0.26),
          age: 0,
          glyph: big
            ? ["*", "+", ":", "/", "\\", "=", "#"][
                Math.floor(this.random() * 7)
              ]
            : ["*", "+", "."][Math.floor(this.random() * 3)],
          team,
        });
      }
    }

    impact(shot, target, x, y) {
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, shot.damage);
        target.shield -= absorbed;
        target.hp -= shot.damage - absorbed;
        const ripple = this.waves.find((wave) => wave.ship === target);
        if (ripple) ripple.age = 0;
        else this.waves.push({ ship: target, age: 0 });
      } else {
        target.hp -= shot.damage;
      }
      this.burst(x, y, target.team, false);
      if (target.hp <= 0) {
        this.burst(target.x, target.y, target.team, target.kind !== "fighter");
        this.ships = this.ships.filter((s) => s !== target);
        this.reserve.push({
          team: target.team,
          kind: target.kind,
          slot: target.slot,
          delay: target.kind === "capital" ? 9 : 2.5 + this.random() * 4,
        });
      }
    }

    fly(ship, dt, desired, speed) {
      const ratio = this.ch / this.cw;
      const angle = Math.atan2(
        Math.sin(desired - ship.heading),
        Math.cos(desired - ship.heading),
      );
      ship.heading += Math.max(-2.3 * dt, Math.min(2.3 * dt, angle));
      ship.speed += (speed - ship.speed) * Math.min(1, dt * 2.7);
      const x = ship.x + Math.cos(ship.heading) * ship.speed * dt;
      const y = ship.y + (Math.sin(ship.heading) * ship.speed * dt) / ratio;
      if (
        ship.ascent ||
        this.planetEntry(ship.x, ship.y, x, y, 1.5) === Infinity
      ) {
        ship.x = x;
        ship.y = y;
      } else {
        const planet = this.launchPlanet();
        const radial = Math.atan2(
          (ship.y - planet.y) * ratio,
          ship.x - planet.x,
        );
        ship.x += Math.cos(radial) * ship.speed * dt;
        ship.y += (Math.sin(radial) * ship.speed * dt) / ratio;
        ship.speed *= 0.85;
      }
    }

    moveShip(ship, dt) {
      const ratio = this.ch / this.cw;
      const planet = this.launchPlanet();
      if (ship.ascent) {
        this.fly(ship, dt, -2.16 - 0.1 * (ship.slot % 3), this.cols * 0.104);
        ship.ascent.push({ x: ship.x, y: ship.y, time: this.time });
        while (
          ship.ascent.length > 38 ||
          this.time - ship.ascent[0].time > 1.05
        )
          ship.ascent.shift();
        if (
          ship.age > 1.85 &&
          Math.hypot(
            (ship.x - planet.x) / planet.radiusX,
            (ship.y - planet.y) / planet.radius,
          ) > 1.23
        )
          ship.ascent = null;
        return;
      }
      if (ship.entering) {
        ship.x += (ship.team ? -1 : 1) * this.cols * 0.072 * dt;
        if (ship.x > ship.width && ship.x < this.cols - ship.width)
          ship.entering = false;
        return;
      }
      const fighter = ship.kind === "fighter";
      const host =
        !fighter && ship.kind === "escort"
          ? this.ships.find(
              (ally) =>
                ally.team === ship.team &&
                ally.kind === "capital" &&
                !ally.entering,
            )
          : null;
      if (!fighter) {
        let x = this.cols * (ship.team ? 0.68 : 0.34);
        let y = this.rows * (ship.team ? 0.38 : 0.51);
        if (host) {
          x = host.x + this.cols * (ship.team ? -0.07 : 0.07);
          y = host.y + this.rows * (ship.slot % 2 ? 0.11 : -0.12);
        }
        x += Math.sin(this.time * 0.074 + ship.phase) * this.cols * 0.066;
        y += Math.sin(this.time * 0.089 + ship.phase) * this.rows * 0.039;
        const speed = this.cols * dt * 0.026;
        const nextX =
          ship.x + Math.max(-speed, Math.min(speed, (x - ship.x) * dt));
        const nextY =
          ship.y +
          Math.max(-speed / ratio, Math.min(speed / ratio, (y - ship.y) * dt));
        if (
          this.planetEntry(ship.x, ship.y, nextX, nextY, ship.width * 0.35) ===
          Infinity
        ) {
          ship.x = nextX;
          ship.y = nextY;
        }
        return;
      }

      if (
        !this.ships.includes(ship.target) ||
        (this.time >= ship.courseUntil && ship.breakUntil <= this.time)
      ) {
        ship.target = this.targetFor(ship);
        ship.courseUntil = this.time + 2.3 + this.random() * 2.4;
      }
      const target = ship.target;
      let x = target ? target.x + target.vx * 0.44 : this.cols * 0.48;
      let y = target ? target.y + target.vy * 0.44 : this.rows * 0.48;
      const distance = Math.hypot(x - ship.x, (y - ship.y) * ratio);
      if (
        target &&
        this.time >= ship.breakUntil &&
        distance < this.cols * 0.046
      ) {
        ship.breakUntil = this.time + 0.76 + this.random() * 0.64;
        ship.breakHeading = ship.heading + ship.turnSide * 0.88;
        ship.turnSide *= -1;
      }
      // Spread the wings at close quarters, including when several pick the same target.
      for (const nearby of this.ships) {
        if (
          nearby === ship ||
          nearby.team !== ship.team ||
          nearby.ascent ||
          nearby.entering
        )
          continue;
        const dx = ship.x - nearby.x;
        const dy = (ship.y - nearby.y) * ratio;
        const length = Math.hypot(dx, dy);
        if (length > 0.01 && length < 9) {
          const steer = ((9 - length) * 2.4) / length;
          x += dx * steer;
          y += (dy * steer) / ratio;
        }
      }
      let heading = Math.atan2((y - ship.y) * ratio, x - ship.x);
      const breaking = this.time < ship.breakUntil;
      if (breaking) heading = ship.breakHeading;
      const look = this.cols * 0.09;
      if (
        ship.x < this.cols * 0.06 ||
        ship.x > this.cols * 0.94 ||
        ship.y < this.rows * 0.09 ||
        ship.y > this.rows * 0.91
      ) {
        heading = Math.atan2(
          (this.rows * 0.47 - ship.y) * ratio,
          this.cols * 0.51 - ship.x,
        );
      }
      if (
        this.planetEntry(
          ship.x,
          ship.y,
          ship.x + Math.cos(heading) * look,
          ship.y + (Math.sin(heading) * look) / ratio,
          4,
        ) !== Infinity
      ) {
        const radial = Math.atan2(
          (ship.y - planet.y) * ratio,
          ship.x - planet.x,
        );
        heading = radial + (Math.sin(heading - radial) >= 0 ? 1.05 : -1.05);
      }
      this.fly(ship, dt, heading, this.cols * (breaking ? 0.128 : 0.089));
    }

    update(dt) {
      this.time += dt;
      for (const ship of this.ships) {
        const x = ship.x;
        const y = ship.y;
        ship.age += dt;
        this.moveShip(ship, dt);
        ship.vx = (ship.x - x) / dt;
        ship.vy = (ship.y - y) / dt;
        ship.flash = Math.max(0, ship.flash - dt);
        ship.cooldown -= dt;
      }
      for (const ship of this.ships) {
        if (ship.ascent || ship.entering || ship.cooldown > 0) continue;
        const target =
          ship.kind === "fighter" ? ship.target : this.targetFor(ship);
        if (target && this.ships.includes(target)) this.fire(ship, target);
      }
      this.shots = this.shots.filter((shot) => this.advanceShot(shot, dt));
      this.particles = this.particles.filter((p) => {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - dt * 0.7;
        p.vy *= 1 - dt * 0.7;
        return p.age < p.life;
      });
      this.blasts = this.blasts.filter((blast) => {
        blast.age += dt;
        return blast.age < 0.72;
      });
      this.waves = this.waves.filter((w) => {
        w.age += dt;
        return w.age < 0.62;
      });
      this.reserve = this.reserve.filter((queued) => {
        queued.delay -= dt;
        if (queued.delay > 0) return true;
        this.spawn(queued.team, queued.kind, queued.slot, true);
        return false;
      });
    }

    put(x, y, char, color) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows || char === " ")
        return;
      const i = y * this.cols + x;
      this.glyphs[i] = char;
      this.colors[i] = color;
    }

    noise(x, y, salt = 0) {
      return (
        (((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ salt) >>> 0) %
          1000) /
        1000
      );
    }

    planet(cx, cy, radius, ringed, foreground = false) {
      const ratio = this.ch / this.cw;
      const rx = radius * ratio;
      const shades = foreground
        ? ["#313a45", "#475464", "#627085", "#8a97aa"]
        : ["#343b50", "#53586e", "#78788d", "#a6a0ad"];
      const ring = (front) => {
        const angle = -0.31;
        for (let layer = 0; layer < 3; layer++) {
          const major = rx * (1.95 + layer * 0.13),
            minor = major * 0.19;
          for (let t = 0; t < Math.PI * 2; t += 0.018) {
            if (Math.sin(t) > 0 !== front) continue;
            const x = Math.cos(t) * major,
              y = Math.sin(t) * minor;
            const xx = cx + x * Math.cos(angle) - y * Math.sin(angle);
            const yy = cy + (x * Math.sin(angle) + y * Math.cos(angle)) / ratio;
            this.put(
              xx,
              yy,
              layer === 1 ? "=" : ".",
              front ? "#b7a39a" : "#46515c",
            );
          }
        }
      };
      if (ringed) ring(false);
      for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const nx = (x - cx) / rx,
            ny = (y - cy) / radius;
          const r2 = nx * nx + ny * ny;
          if (r2 > 1) continue;
          const nz = Math.sqrt(1 - r2);
          const light = Math.max(0, -0.62 * nx - 0.35 * ny + 0.69 * nz);
          const grain = this.noise(x, y, foreground ? 67 : 113);
          const bands = Math.sin(ny * 22 + nx * 3 + Math.sin(nx * 6)) * 0.07;
          const value = Math.max(
            0,
            Math.min(0.99, light * 0.85 + grain * 0.2 + bands),
          );
          const ramp = " .,:;=+*#%@";
          const glyph = ramp[Math.floor(value * (ramp.length - 1))];
          this.put(
            x,
            y,
            glyph === " " ? "." : glyph,
            shades[Math.min(3, Math.floor(value * 4))],
          );
        }
      }
      // A few outlined craters make the nearer moon read as a physical surface.
      if (foreground) {
        for (const [ox, oy, r] of [
          [-0.35, -0.36, 0.12],
          [0.28, -0.55, 0.09],
          [0.61, -0.11, 0.13],
          [-0.02, -0.78, 0.045],
        ]) {
          for (let a = 0; a < Math.PI * 2; a += 0.16) {
            this.put(
              cx + rx * (ox + r * Math.cos(a)),
              cy + radius * (oy + r * Math.sin(a)),
              Math.sin(a) > 0 ? "_" : ".",
              shades[2],
            );
          }
        }
      }
      if (ringed) ring(true);
    }

    buildStation() {
      const points = [];
      const add = (x, y, z, nx, ny, nz, mat = 0, glyph = "") =>
        points.push([x, y, z, nx, ny, nz, mat, glyph]);
      const unit = (a) => {
        const l = Math.hypot(...a) || 1;
        return a.map((v) => v / l);
      };
      const cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
      const tube = (a, b, r, material = 1, segments = 18) => {
        const axis = unit(b.map((v, i) => v - a[i]));
        const u = unit(
          cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]),
        );
        const v = cross(axis, u);
        const steps = Math.max(
          2,
          Math.ceil(Math.hypot(...b.map((n, i) => n - a[i])) / 0.035),
        );
        for (let j = 0; j <= steps; j++)
          for (let k = 0; k < segments; k++) {
            const angle = (k / segments) * Math.PI * 2;
            const n = u.map(
              (q, i) => q * Math.cos(angle) + v[i] * Math.sin(angle),
            );
            const p = a.map((q, i) => q + ((b[i] - q) * j) / steps + n[i] * r);
            let mat = material;
            if (
              material === 0 &&
              (j % 17 < 2 || (j > steps * 0.76 && j < steps * 0.82))
            )
              mat = 1;
            if (material === 0 && j % 31 === 4 && k % 5 < 2) mat = 3;
            add(...p, ...n, mat);
          }
      };
      const torus = (radius, thickness, rail = false) => {
        for (let i = 0; i < 600; i++)
          for (let j = 0; j < (rail ? 12 : 36); j++) {
            const u = (i / 600) * Math.PI * 2,
              v = (j / (rail ? 12 : 36)) * Math.PI * 2;
            const cu = Math.cos(u),
              su = Math.sin(u),
              cv = Math.cos(v),
              sv = Math.sin(v);
            const panel = (i % 25) / 25;
            let mat = rail ? 1 : 0;
            if (!rail && panel < 0.07) mat = 1;
            if (
              !rail &&
              Math.abs(sv) < 0.18 &&
              cv > 0.5 &&
              panel > 0.28 &&
              panel < 0.65
            )
              mat = 3;
            add(
              (radius + thickness * cv) * cu,
              thickness * sv,
              (radius + thickness * cv) * su,
              cv * cu,
              sv,
              cv * su,
              mat,
            );
          }
      };
      torus(2.85, 0.22);
      torus(2.59, 0.035, true);
      torus(3.09, 0.025, true);
      tube([0, -1.6, 0], [0, 1.25, 0], 0.37, 0, 60);
      for (const y of [-1.5, -1.3, -0.75, 0.65, 1.1])
        tube([0, y, 0], [0, y + 0.045, 0], 0.41, 1, 48);
      // A rounded observation deck at the lower end of the axial hub.
      for (let i = 0; i < 80; i++)
        for (let j = 0; j < 28; j++) {
          const u = (i / 80) * Math.PI * 2,
            v = (j / 28) * Math.PI * 0.65;
          const n = [
            Math.cos(u) * Math.sin(v),
            -Math.cos(v),
            Math.sin(u) * Math.sin(v),
          ];
          add(
            n[0] * 0.45,
            -1.6 + n[1] * 0.45,
            n[2] * 0.45,
            ...n,
            j > 17 && j < 21 && i % 7 < 3 ? 3 : 1,
          );
        }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.14;
        const outer = [2.84 * Math.cos(a), 0, 2.84 * Math.sin(a)];
        tube([0.3 * Math.cos(a), 0, 0.3 * Math.sin(a)], outer, 0.085, 0, 20);
        tube([0, 1.14, 0], outer, 0.015, 1, 8);
        tube([0, -1.18, 0], outer, 0.012, 1, 8);
      }
      // Flat solar arrays, with their frames and individual cell divisions.
      for (const sign of [-1, 1]) {
        const center = [sign * 1.35, 0.95, 1.25];
        tube([sign * 0.9, 0, 1.25], [sign * 0.9, 0.95, 1.25], 0.035, 1, 12);
        for (let i = 0; i <= 72; i++)
          for (let j = 0; j <= 34; j++) {
            const x = (i / 72 - 0.5) * 1.32,
              y = (j / 34 - 0.5) * 0.62;
            const frame = i < 2 || i > 70 || j < 2 || j > 32;
            const grid = i % 12 === 0 || j % 9 === 0;
            add(
              center[0] + x,
              center[1] + y,
              center[2] + y * 0.16,
              0,
              0.16,
              -0.98,
              frame ? 0 : grid ? 1 : 2,
            );
          }
      }
      const dish = (center, radius) => {
        const normal = unit([0.15, 0.42, -0.9]);
        const u = unit(cross(normal, [0, 1, 0])),
          v = cross(normal, u);
        for (let r = 0; r <= 36; r++)
          for (let k = 0; k < 100; k++) {
            const rr = (r / 36) * radius,
              a = (k / 100) * Math.PI * 2;
            const depth = rr * rr * 0.48;
            const p = center.map(
              (q, i) =>
                q +
                u[i] * Math.cos(a) * rr +
                v[i] * Math.sin(a) * rr +
                normal[i] * depth,
            );
            add(...p, ...normal, r > 33 ? 1 : 0);
          }
        const feed = center.map((q, i) => q + normal[i] * radius * 0.65);
        tube(center, feed, 0.015, 1, 8);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const rim = center.map(
            (q, j) =>
              q +
              u[j] * Math.cos(a) * radius +
              v[j] * Math.sin(a) * radius +
              normal[j] * radius * radius * 0.48,
          );
          tube(rim, feed, 0.012, 1, 8);
        }
      };
      tube([0, 1.15, 0], [0.12, 2.45, 0.15], 0.045, 1, 14);
      dish([0.12, 2.45, 0.15], 0.5);
      tube([-2.2, 0.1, 0.8], [-2.2, 0.82, 0.8], 0.025, 1, 10);
      dish([-2.2, 0.84, 0.8], 0.23);
      this.stationPoints = points;
      const materials = [
        [213, 210, 185],
        [125, 151, 170],
        [174, 138, 84],
        [236, 182, 112],
      ];
      this.stationColors = materials.map((base) =>
        Array.from({ length: 16 }, (_, index) => {
          const intensity = 0.5 + (index / 15) * 0.5;
          return (
            "#" +
            base
              .map((value) =>
                Math.round(value * intensity)
                  .toString(16)
                  .padStart(2, "0"),
              )
              .join("")
          );
        }),
      );
    }

    station() {
      if (!this.stationPoints) this.buildStation();
      const spin = this.time * 0.012 + 0.18,
        tilt = -0.67,
        roll = -0.28;
      const sy = Math.sin(spin),
        cy = Math.cos(spin),
        sx = Math.sin(tilt),
        cx = Math.cos(tilt),
        sz = Math.sin(roll),
        cz = Math.cos(roll);
      const rotate = (x, y, z) => {
        const xx = x * cy + z * sy,
          zz = -x * sy + z * cy;
        const yy = y * cx - zz * sx,
          zzz = y * sx + zz * cx;
        return [xx * cz - yy * sz, xx * sz + yy * cz, zzz];
      };
      const a = rotate(1, 0, 0),
        b = rotate(0, 1, 0),
        c = rotate(0, 0, 1);
      const depth = new Float32Array(this.cols * this.rows).fill(Infinity);
      const originX = this.cols * 0.81,
        originY = this.rows * 0.176;
      const scale = Math.min(this.width * 0.013, this.height * 0.032);
      const ramp = " ..::==++##";
      for (let i = 0; i < this.stationPoints.length; i++) {
        const p = this.stationPoints[i];
        const nz = p[3] * a[2] + p[4] * b[2] + p[5] * c[2];
        if (nz > 0.12) continue;
        const xx = p[0] * a[0] + p[1] * b[0] + p[2] * c[0];
        const yy = p[0] * a[1] + p[1] * b[1] + p[2] * c[1];
        const zz = p[0] * a[2] + p[1] * b[2] + p[2] * c[2];
        const perspective = 10 / (10 + zz);
        const x = Math.round(originX + (xx * scale * perspective) / this.cw);
        const y = Math.round(originY - (yy * scale * perspective) / this.ch);
        if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue;
        const idx = y * this.cols + x;
        if (zz > depth[idx]) continue;
        depth[idx] = zz;
        const nx = p[3] * a[0] + p[4] * b[0] + p[5] * c[0];
        const ny = p[3] * a[1] + p[4] * b[1] + p[5] * c[1];
        let light =
          0.25 +
          0.75 * Math.max(0, Math.min(1, -nx * 0.38 + ny * 0.58 - nz * 0.69));
        if (p[6] === 3) light = 0.88;
        const grain = ((i % 13) / 13) * 0.08;
        const glyph =
          p[7] ||
          ramp[
            Math.max(1, Math.min(9, Math.floor((light * 0.83 + grain) * 9)))
          ];
        this.put(
          x,
          y,
          glyph,
          this.stationColors[p[6]][Math.min(15, Math.round(light * 15))],
        );
      }
    }

    drawLaunchPlanet() {
      const { x, y, radius, radiusX, padX, padY } = this.launchPlanet();
      const ocean = ["#253043", "#3c5774", "#6087a7", "#9ec0d1"];
      const land = ["#344044", "#536359", "#788574", "#a2a791"];
      for (let row = Math.ceil(y - radius); row <= y + radius; row++) {
        for (let col = Math.ceil(x - radiusX); col <= x + radiusX; col++) {
          const nx = (col - x) / radiusX;
          const ny = (row - y) / radius;
          const squared = nx * nx + ny * ny;
          if (squared > 1) continue;
          const depth = Math.sqrt(1 - squared);
          const light = Math.max(0, -0.54 * nx - 0.49 * ny + 0.68 * depth);
          const terrain = Math.sin(nx * 6 + ny * 4) + Math.cos(nx * 3 - ny * 7);
          const cloud = Math.sin(ny * 14 + nx * 2 + Math.sin(nx * 4)) > 0.84;
          const level = Math.min(3, Math.floor(light * 4));
          const rim = squared > 0.89;
          const glyph = rim
            ? ":"
            : cloud && light > 0.38
              ? "="
              : (terrain > 0.48 ? ".:+#" : "..:*")[level];
          const shade = rim
            ? ocean[light > 0.32 ? 3 : 1]
            : cloud && light > 0.38
              ? ocean[Math.min(3, level + 1)]
              : (terrain > 0.48 ? land : ocean)[level];
          this.put(col, row, glyph, shade);
        }
      }
      const beacon = "#ffd59b";
      this.put(padX - 2, padY + 1, "[", beacon);
      this.put(padX - 1, padY + 1, "=", beacon);
      this.put(padX, padY + 1, "=", beacon);
      this.put(padX + 1, padY + 1, "]", beacon);
      const launchAge = this.time - (this.lastLaunch ?? -Infinity);
      if (launchAge < 0.35) {
        this.put(padX - 1, padY, "-", beacon);
        this.put(padX, padY, "*", beacon);
        this.put(padX + 1, padY, "-", beacon);
      } else if (Math.sin(this.time * 4) > 0.35)
        this.put(padX + 2, padY, ".", beacon);
    }

    smoothNoise(x, y, salt) {
      const ix = Math.floor(x),
        iy = Math.floor(y);
      const fx = x - ix,
        fy = y - iy;
      const u = fx * fx * (3 - 2 * fx),
        v = fy * fy * (3 - 2 * fy);
      const a = this.noise(ix, iy, salt),
        b = this.noise(ix + 1, iy, salt);
      const c = this.noise(ix, iy + 1, salt),
        d = this.noise(ix + 1, iy + 1, salt);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    }

    // The dense, stationary ASCII planet only needs painting when the canvas changes size.
    paintOrbit() {
      const canvas = document.getElementById("orbit-art");
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(this.dpr, this.dpr);
      this.makeSky();
      ctx.font = this.cw * 1.68 + "px ui-monospace, monospace";
      ctx.textBaseline = "top";
      for (const point of this.sky) {
        ctx.fillStyle = point.color;
        ctx.fillText(point.glyph, point.x * this.cw, point.y * this.ch);
      }
      this.sky = [];
      const narrow = this.width <= 760;
      const size = Math.min(
        this.height * 0.16,
        this.width * (narrow ? 0.19 : 0.092),
      );
      const cx = this.width * (narrow ? 0.61 : 0.79);
      const cy = this.height * (narrow ? 0.83 : 0.49);
      ctx.globalAlpha = 0.78;
      const step = Math.max(2.1, size / 43);
      const angle = -0.31;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.font = step * 1.65 + "px monospace";
      ctx.textBaseline = "middle";
      const shades = [
        "#182639",
        "#223952",
        "#2e5176",
        "#3c6b9f",
        "#558ec2",
        "#7fb3e6",
        "#a6d4ff",
        "#dcefff",
        "#f9feff",
      ];
      const glyphs = ".:-=+*#%@";
      for (let row = -52; row <= 52; row++) {
        const y = (row * step * 1.35) / size;
        for (let col = -100; col <= 100; col++) {
          const x = (col * step) / size;
          const u = x * cos + y * sin;
          const v = -x * sin + y * cos;
          const depth = 1 - u * u - v * v;
          const ring = Math.hypot(u, v * 4.7);
          const grain = this.noise(col, row, 97);
          let intensity;
          if (ring >= 1.24 && ring < 2.12 && (depth < 0 || v > 0)) {
            if ((ring > 1.72 && ring < 1.79) || (ring > 1.95 && ring < 2.06))
              continue;
            const band = 0.5 + 0.5 * Math.cos(ring * 95);
            intensity = 0.39 + 0.32 * band + 0.29 * grain;
            if (v < 0 && u > 0) intensity *= 0.54;
            if (ring < 1.4) intensity *= 0.5;
          } else if (depth >= 0) {
            const z = Math.sqrt(depth);
            const latitude = v + z * 0.18 + Math.sin(u * 7 + v * 14) * 0.014;
            const bands =
              0.1 * Math.cos(latitude * 38) + 0.05 * Math.sin(latitude * 96);
            const sunlight = Math.max(0, -0.67 * u - 0.6 * v + 0.4 * z);
            const rim = Math.pow(1 - z, 3) * 0.46;
            intensity =
              0.06 + rim + sunlight * (0.78 + bands) + (grain - 0.5) * 0.2;
          } else continue;
          const index = Math.max(0, Math.min(8, Math.floor(intensity * 9)));
          ctx.fillStyle = shades[index];
          ctx.fillText(glyphs[index], cx + x * size, cy + y * size);
        }
      }
    }

    makeSky() {
      this.sky = [];
      const colors = [
        ["#1e2b43", "#31486c", "#45608a", "#627cac"],
        ["#2b2541", "#423257", "#604777", "#806296"],
        ["#142c36", "#254851", "#36656b", "#528685"],
      ];
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const u = x / this.cols,
            v = y / this.rows;
          const warp = this.smoothNoise(u * 5 + 2, v * 3, 573);
          const band = 0.77 - u * 0.59 + Math.sin(u * 7) * 0.12;
          const falloff = Math.exp(
            -Math.pow((v - band + (warp - 0.5) * 0.28) / 0.16, 2),
          );
          const clouds =
            this.smoothNoise(u * 8, v * 5, 194) * 0.53 +
            this.smoothNoise(u * 22, v * 13, 801) * 0.3 +
            this.smoothNoise(u * 51, v * 32, 132) * 0.17;
          const intensity = falloff * Math.max(0, (clouds - 0.19) * 1.48);
          const grain = this.noise(x, y, 703);
          if (intensity < 0.055 || grain > intensity + 0.24) continue;
          const layer = this.smoothNoise(u * 4 + 8, v * 4, 824);
          const palette = colors[layer < 0.38 ? 2 : layer > 0.57 ? 1 : 0];
          const level = Math.min(3, Math.floor(intensity * 4.2));
          this.sky.push({
            x,
            y,
            glyph: [".", ":", "+", "*"][level],
            color: palette[level],
          });
        }
      }
      // A tilted spiral with a dense core and two open arms sits far behind the ships.
      const centerX = this.cols * 0.51,
        centerY = this.rows * 0.2;
      const radiusX = this.cols * (this.small ? 0.092 : 0.074);
      const radiusY = this.rows * 0.083;
      const galaxy = ["#414765", "#667395", "#9ca7c4", "#d2cce3"];
      for (
        let y = Math.floor(centerY - radiusY * 1.65);
        y <= centerY + radiusY * 1.65;
        y++
      ) {
        for (
          let x = Math.floor(centerX - radiusX);
          x <= centerX + radiusX;
          x++
        ) {
          const nx = (x - centerX) / radiusX;
          const ny = (y - centerY + (x - centerX) * 0.19) / radiusY;
          const radius = Math.hypot(nx, ny);
          if (radius > 1) continue;
          const angle = Math.atan2(ny, nx);
          const arms = Math.pow(
            Math.max(0, Math.cos(2 * (angle - radius * 4.7))),
            2.8,
          );
          const intensity = Math.min(
            1,
            Math.exp(-radius * 6.5) * 1.32 + arms * (1 - radius) * 0.65,
          );
          if (this.noise(x, y, 817) > Math.min(1, intensity * 1.8)) continue;
          const level = Math.min(3, Math.floor(intensity * 4));
          this.sky.push({
            x,
            y,
            glyph: [".", ":", "+", "*"][level],
            color: galaxy[level],
          });
        }
      }
    }

    drawSpace() {
      for (const cloud of this.sky || [])
        this.put(cloud.x, cloud.y, cloud.glyph, cloud.color);
      const streak = (this.time + 3) % 14;
      if (meteors.checked && streak < 1.6) {
        const x = Math.floor(this.cols * (0.96 - streak * 0.21)),
          y = Math.floor(this.rows * (0.05 + streak * 0.24));
        for (let n = 0; n < 9; n++)
          this.put(
            x + n,
            y - Math.round(n * 0.55),
            n === 0 ? "*" : n < 4 ? "/" : ".",
            n < 2 ? "#e4f0ff" : n < 5 ? "#8597af" : "#475365",
          );
      }
      for (const star of this.stars || []) {
        const bright =
          star.bright && Math.sin(this.time * 0.55 + star.phase) > -0.55;
        this.put(star.x, star.y, star.glyph, bright ? "#c1cde0" : "#596477");
        if (star.glyph === "+" && bright) {
          this.put(star.x - 1, star.y, "-", "#6b7f9e");
          this.put(star.x + 1, star.y, "-", "#6b7f9e");
        }
      }
      if (studio) {
        this.planet(
          this.cols * 0.155,
          this.rows * 0.255,
          this.rows * (this.small ? 0.105 : 0.129),
          true,
        );
        this.planet(
          this.cols * 0.38,
          this.rows * 0.13,
          this.rows * 0.043,
          false,
        );
        this.planet(
          this.cols * 0.935,
          this.rows * 0.51,
          this.rows * 0.043,
          false,
          true,
        );
        this.planet(
          this.cols * 0.68,
          this.rows * 0.87,
          this.rows * 0.029,
          false,
        );
        this.station();
      }
      this.drawLaunchPlanet();
      for (const rock of this.asteroids || []) {
        const x = ((rock.x + this.time * rock.speed) % 1.18) - 0.09;
        const y = 0.735 - x * 0.26 + rock.y * 0.117 + Math.sin(x * 9) * 0.034;
        const px = x * this.cols,
          py = y * this.rows;
        if (this.planetEntry(px, py, px, py) !== Infinity) continue;
        const glow = Math.sin(this.time * 0.65 + rock.phase) > 0;
        this.put(px, py, rock.near ? "o" : ":", glow ? "#b1a69a" : "#645d64");
        if (rock.near) this.put(px - 1, py, ".", "#554d58");
      }
      // Cargo traffic runs on separate lanes and never participates in targeting.
      for (let i = 0; i < (this.small ? 3 : 6); i++) {
        const east = i % 2 === 0;
        const transit =
          ((this.time * (0.014 + i * 0.0019) + i * 0.27 + 0.15) % 1.18) - 0.09;
        const u = east ? transit : 1 - transit;
        const v =
          i % 3 === 0
            ? 0.16 + u * 0.065
            : i % 3 === 1
              ? 0.91 - 0.13 * u
              : 0.8 - 0.66 * u;
        const x = u * this.cols,
          y = v * this.rows;
        if (this.planetEntry(x, y, x, y, 2) !== Infinity) continue;
        const dir = east ? 1 : -1;
        this.put(x - dir * 2, y, ".", "#7b6c66");
        this.put(x - dir, y, "=", "#b19b7c");
        this.put(x, y, east ? ">" : "<", "#e4cba3");
      }
      if (!this.small) {
        const x = (((this.time * 0.016 + 0.23) % 1.2) - 0.1) * this.cols;
        const y = (0.876 - (0.05 * x) / this.cols) * this.rows;
        if (this.planetEntry(x, y, x + 12, y, 4) === Infinity) {
          for (const [offset, hull] of [
            [-1, "   [_][_]"],
            [0, "::[+]+[+]>"],
            [1, "    -==-"],
          ]) {
            for (let column = 0; column < hull.length; column++) {
              this.put(
                x + column,
                y + offset,
                hull[column],
                offset === 0 ? "#d6bb92" : "#9a9187",
              );
            }
          }
          this.put(x - 1, y, "-", "#9a765c");
          this.put(x - 3, y, ".", "#655867");
        }
      }
    }

    drawFighter(ship, palette) {
      // Quantize the silhouette to eight headings while keeping the route continuous.
      const heading = (Math.round(ship.heading / (Math.PI / 4)) * Math.PI) / 4;
      const noseX = Math.cos(heading);
      const noseY = Math.sin(heading);
      const ratio = this.cw / this.ch;
      const turnGlyph = [">", "\\", "v", "/", "<", "\\", "^", "/"][
        ((Math.round((heading * 4) / Math.PI) % 8) + 8) % 8
      ];
      const paint = (forward, wing, glyph, color) =>
        this.put(
          ship.x + noseX * forward - noseY * wing,
          ship.y + (noseY * forward + noseX * wing) * ratio,
          glyph,
          color,
        );
      const hull = palette.hull[ship.team];
      const trim = palette.trim[ship.team];
      const engine = palette.engine[ship.team];
      paint(-4.3, 0, ".", palette.debris);
      paint(-2.8, 0, ":", engine);
      for (const side of [-1, 1]) {
        paint(ship.team ? 0 : -1.1, side * 1.8, ship.team ? "=" : "+", hull);
      }
      paint(0, 0, ship.team ? "o" : "*", trim);
      paint(2, 0, turnGlyph, ship.flash ? palette.shot[ship.team] : hull);
      if (ship.flash) paint(3.2, 0, "+", palette.shot[ship.team]);
    }

    drawShip(ship, palette) {
      if (!ship.active) return;
      if (ship.kind === "fighter") {
        this.drawFighter(ship, palette);
        return;
      }
      const flip = !!ship.team;
      const x0 = Math.round(ship.x - ship.width / 2);
      const y0 = Math.round(ship.y - ship.height / 2);
      for (let y = 0; y < ship.height; y++) {
        for (let x = 0; x < ship.width; x++) {
          let char = ship.sprite[y][flip ? ship.width - 1 - x : x];
          if (flip) char = MIRROR[char] || char;
          if (char === " ") continue;
          const hash = ((x * 17 + y * 31 + ship.slot * 19) % 97) / 97;
          if (
            ship.hp < ship.maxHP * 0.5 &&
            hash < (1 - ship.hp / ship.maxHP) * 0.13
          )
            char = ":";
          const cockpit = "oO".includes(char);
          const trim = "[]#".includes(char);
          const color = cockpit
            ? palette.engine[ship.team]
            : trim
              ? palette.trim[ship.team]
              : palette.hull[ship.team];
          this.put(x0 + x, y0 + y, char, color);
        }
      }
      const direction = flip ? 1 : -1;
      const engineX =
        ship.x +
        direction * (ship.width * 0.5 - (ship.kind === "capital" ? 1 : 0));
      const exhaust = ship.kind === "capital" ? 4 : 3;
      const bands = ship.kind === "capital" ? [-1, 0, 1] : [0];
      for (const band of bands)
        for (let i = 0; i < exhaust; i++) {
          const flicker = Math.sin(this.time * 17 + i * 2 + ship.phase) > -0.2;
          this.put(
            engineX + direction * (i + 1),
            ship.y + band,
            i === 0 ? "=" : flicker ? "~" : "-",
            i < 2 ? palette.engine[ship.team] : palette.debris,
          );
        }
      if (ship.flash > 0) {
        this.put(
          ship.x - direction * ship.width * 0.45,
          ship.y,
          "+",
          palette.shot[ship.team],
        );
      }
    }

    draw() {
      if (!this.ctx || !this.cols) return;
      const ctx = this.ctx;
      const palette = PALETTE;
      this.glyphs = new Array(this.cols * this.rows).fill(" ");
      this.colors = new Array(this.cols * this.rows).fill("#353b43");
      this.drawSpace();
      for (const ship of this.ships || []) {
        if (!ship.ascent) continue;
        for (const point of ship.ascent) {
          const fresh = this.time - point.time < 0.23;
          this.put(
            point.x,
            point.y,
            fresh ? "+" : ".",
            fresh ? palette.spark : palette.engine[ship.team],
          );
        }
      }
      for (const ship of this.ships || []) this.drawShip(ship, palette);
      for (const shot of this.shots || []) {
        const dx = shot.vx,
          dy = shot.vy;
        const mag = Math.hypot(dx, (dy * this.ch) / this.cw) || 1;
        const glyph =
          Math.abs(dy) < Math.abs(dx) * 0.38
            ? "-"
            : Math.abs(dx) < Math.abs(dy) * 0.5
              ? "|"
              : dx * dy > 0
                ? "\\"
                : "/";
        // Keep the tail at or ahead of the point where the bolt was fired.
        const length = Math.min(shot.heavy ? 12 : 5, mag * shot.age);
        for (let i = Math.floor(length); i >= 0; i--) {
          const color =
            i === 0
              ? "#f5f7ef"
              : i < length * 0.73
                ? palette.shot[shot.team]
                : palette.hull[shot.team];
          this.put(
            shot.x - (dx / mag) * i,
            shot.y - (dy / mag) * i,
            glyph,
            color,
          );
        }
      }
      for (const wave of this.waves || []) {
        const ship = wave.ship;
        if (!ship.active || ship.hp <= 0) continue;
        const ry = ship.height * 0.57 + 0.5 + wave.age * 2;
        const rx = ship.width * 0.52 + 1 + wave.age * 2;
        for (let a = 0; a < Math.PI * 2; a += 0.16) {
          const glyph =
            Math.abs(Math.cos(a)) > 0.7
              ? Math.cos(a) > 0
                ? ")"
                : "("
              : Math.sin(a) > 0
                ? "."
                : "'";
          this.put(
            ship.x + Math.cos(a) * rx,
            ship.y + Math.sin(a) * ry,
            glyph,
            palette.shield[ship.team],
          );
        }
      }
      for (const blast of this.blasts || []) {
        const radius = 1 + blast.age * 22;
        const color =
          blast.age < 0.18
            ? palette.spark
            : blast.age < 0.36
              ? palette.engine[blast.team]
              : palette.debris;
        for (let a = 0; a < Math.PI * 2; a += 0.32) {
          this.put(
            blast.x + Math.cos(a) * radius,
            blast.y + Math.sin(a) * radius * 0.6,
            blast.age < 0.22 ? "*" : ".",
            color,
          );
        }
        if (blast.age < 0.14) this.put(blast.x, blast.y, "#", palette.spark);
      }
      for (const p of this.particles || [])
        this.put(
          p.x,
          p.y,
          p.glyph,
          p.age < 0.15 ? palette.spark : palette.debris,
        );
      if (studio) {
        ctx.fillStyle = "#101214";
        ctx.fillRect(0, 0, this.width, this.height);
      } else {
        ctx.clearRect(0, 0, this.width, this.height);
      }
      ctx.font = `${this.cw * 1.68}px ui-monospace, monospace`;
      ctx.textBaseline = "top";
      // Group color changes, with explicit cell positions for font fallbacks.
      for (let y = 0; y < this.rows; y++) {
        let start = 0;
        while (start < this.cols) {
          const base = y * this.cols + start;
          if (this.glyphs[base] === " ") {
            start++;
            continue;
          }
          const color = this.colors[base];
          let end = start + 1;
          while (
            end < this.cols &&
            this.colors[y * this.cols + end] === color &&
            this.glyphs[y * this.cols + end] !== " "
          )
            end++;
          ctx.fillStyle = color;
          // Explicit cell positions keep the grid aligned across font fallbacks.
          for (let x = start; x < end; x++)
            ctx.fillText(
              this.glyphs[y * this.cols + x],
              x * this.cw,
              y * this.ch,
            );
          start = end;
        }
      }
    }

    syncAnimation() {
      if (
        this.ctx &&
        !this.paused &&
        this.visible &&
        !this.studioInteracting &&
        !document.hidden
      ) {
        if (this.frameRequest === null)
          this.frameRequest = requestAnimationFrame(this.frame);
      } else {
        if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
        this.frameRequest = null;
        this.lastFrame = 0;
        this.elapsed = 0;
      }
    }

    frame(now) {
      this.frameRequest = null;
      const elapsed = this.lastFrame
        ? Math.min((now - this.lastFrame) / 1000, 0.1)
        : 0;
      this.lastFrame = now;
      this.elapsed += elapsed;
      if (this.elapsed >= 1 / (this.small ? 20 : 30)) {
        const dt = this.elapsed;
        this.elapsed = 0;
        this.update((dt * SIM_SPEED * speed.value) / 100);
        this.draw();
      }
      this.syncAnimation();
    }
  }

  const sky = document.getElementById("skyOptions"),
    toggle = document.getElementById("skyToggle");
  const light = sky.querySelector("#light"),
    speed = sky.querySelector("#speed"),
    meteors = sky.querySelector("#meteors");
  toggle.onclick = () => {
    sky.hidden = !sky.hidden;
    toggle.setAttribute("aria-expanded", String(!sky.hidden));
  };
  const scene = canvas.closest(".scene");
  function adjust() {
    scene.style.opacity = light.value / 100;
    try {
      localStorage.setItem(
        "dx:sky",
        JSON.stringify([light.value, speed.value, meteors.checked]),
      );
    } catch {}
  }
  try {
    const saved = JSON.parse(localStorage.getItem("dx:sky"));
    if (saved) {
      [light.value, speed.value, meteors.checked] = saved;
      adjust();
    }
  } catch {}
  sky.oninput = adjust;
  sky.querySelector("#skyReset").onclick = () => {
    scene.style.opacity = "";
    light.value = Math.round(Number(getComputedStyle(scene).opacity) * 100);
    speed.value = 100;
    meteors.checked = true;
    try {
      localStorage.removeItem("dx:sky");
    } catch {}
  };
  const battle = new Battle(canvas);
  const pause = document.getElementById("pause");
  function syncPause() {
    pause.title = battle.paused ? "Play" : "Pause";
    pause.textContent = pause.title;
    pause.setAttribute(
      "aria-label",
      battle.paused ? "Play battle" : "Pause battle",
    );
    battle.syncAnimation();
  }
  syncPause();
  window.addEventListener("orbit-motion", (event) => {
    battle.paused =
      !event.detail || matchMedia("(prefers-reduced-motion: reduce)").matches;
    syncPause();
  });
  window.addEventListener("orbit:studio-interaction", (event) => {
    battle.studioInteracting = event.detail;
    battle.syncAnimation();
  });
  pause.addEventListener("click", () => {
    battle.paused = !battle.paused;
    syncPause();
  });
  document.getElementById("replay").addEventListener("click", () => {
    battle.reset();
    battle.elapsed = 0;
  });
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const courses = tabs.slice(2);
  const group = document.createElement("button"),
    sub = document.createElement("div");
  group.textContent = "University";
  group.id = "university";
  group.setAttribute("aria-controls", "courses");
  sub.id = "courses";
  sub.setAttribute("aria-label", "Courses");
  sub.setAttribute("role", "group");
  const main = tabs[0].parentNode;
  main.after(sub);
  main.append(group);
  sub.append(...courses);
  let lastCourse = courses[0];
  group.onclick = () =>
    selectTab(lastCourse.getAttribute("aria-controls"), true);
  function selectTab(id, updateURL) {
    const current =
      tabs.find((t) => t.getAttribute("aria-controls") === id) || tabs[0];
    sub.hidden = !courses.includes(current);
    group.setAttribute("aria-expanded", String(!sub.hidden));
    if (!sub.hidden) lastCourse = current;
    tabs.forEach((tab) => {
      const selected = tab === current;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden =
        !selected;
    });
    if (studio) {
      window.dispatchEvent(
        new CustomEvent("orbit:section", {
          detail: current.getAttribute("aria-controls"),
        }),
      );
    } else {
      const row = current.parentElement;
      if (
        current.offsetLeft < row.scrollLeft ||
        current.offsetLeft + current.offsetWidth >
          row.scrollLeft + row.clientWidth - 32
      ) {
        row.scrollLeft =
          current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
      }
    }
    if (
      updateURL &&
      location.hash !== "#" + current.getAttribute("aria-controls")
    ) {
      history.pushState(null, "", "#" + current.getAttribute("aria-controls"));
    }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      if (!tab.isContentEditable)
        selectTab(tab.getAttribute("aria-controls"), true);
    });
    tab.addEventListener("keydown", (event) => {
      let index = i;
      if (event.key === "ArrowRight") index = (i + 1) % tabs.length;
      else if (event.key === "ArrowLeft")
        index = (i + tabs.length - 1) % tabs.length;
      else if (event.key === "Home") index = 0;
      else if (event.key === "End") index = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[index].focus();
      selectTab(tabs[index].getAttribute("aria-controls"), true);
    });
  });
  window.addEventListener("popstate", () =>
    selectTab(location.hash.slice(1), false),
  );
  window.addEventListener("hashchange", () =>
    selectTab(location.hash.slice(1), false),
  );
  document.addEventListener("visibilitychange", () => battle.syncAnimation());
  selectTab(location.hash.slice(1), false);
})();
