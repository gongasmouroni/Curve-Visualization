# WebGL Cubic Curve Visualiser

An interactive WebGL 2.0 application for drawing and animating cubic spline curves in the browser. Developed from the $10^{th}$ of October 2024 to $14^{th}$ of October 2024.

**Authors:** Gonçalo Mourão - Gustavo Sousa

---

## Overview

This application lets you draw complex cubic curves by placing control points on a canvas. Once saved, curves animate autonomously — each control point moves independently, bouncing within a configurable boundary. All curve geometry is computed entirely on the GPU via GLSL vertex shaders.

Three curve types are supported:

- **B-Spline** — smooth curves using a sliding window of 4 control points; C2-continuous at joins
- **Catmull-Rom** — curves that pass through the control points themselves
- **Bézier** — classic cubic Bézier segments; control points must be groups of 3n+1

---

## Features

- Draw curves **point-by-point** (click) or **freehand** (click and drag)
- Switch between B-Spline, Catmull-Rom, and Bézier equations at any time
- GPU-side curve evaluation — the vertex shader receives a point index and computes the curve position directly
- Per-point velocity with a blended random offset for natural-looking independent motion
- Configurable movement boundary that curves bounce within
- Two point rendering styles: solid circle and distance-based fade
- **Creeper mode** 🟩 — Minecraft-themed background with music, points rendered as Creeper faces
- **Pac-Man mode** 🟡 — points rendered as Pac-Man characters

---

## Controls

### Drawing
| Action | Result |
|---|---|
| Click | Add a control point |
| Click + drag | Add points continuously along the drag path |
| `z` | Finish and save the current curve |
| `r` | Discard the current in-progress curve |
| `e` | Delete the last saved curve |
| `c` | Clear all curves |

### Animation
| Key | Result |
|---|---|
| `Space` | Pause / resume animation |
| `>` / `<` | Increase / decrease animation speed |
| `→` `↑` | Expand the movement boundary |
| `←` `↓` | Shrink the movement boundary |

### Display
| Key | Result |
|---|---|
| `p` | Show / hide sample points |
| `l` | Show / hide curve lines |
| `b` | Cycle point rendering style |
| `+` / `-` | Increase / decrease curve segments (1–50) |
| `d` | Reset all settings to defaults |

### Modes
| Key | Result |
|---|---|
| `f` | Toggle Creeper mode |
| `m` | Toggle Pac-Man mode |

---

## Technical Details

### Architecture

- **`app.js`** — application logic: WebGL setup, event handling, animation loop, curve storage and CPU-side control point animation
- **`shader.vert`** — vertex shader that evaluates curve position from an integer index uniform; supports all three curve types via a `switch` on `u_currentEquation`
- **`shader.frag`** — fragment shader that renders each sample point as a circle, Creeper face, or Pac-Man character
- **`shaderScreen.vert` / `shaderScreen.frag`** — secondary shader pair that draws the movement boundary rectangle

### GPU Curve Evaluation

Rather than computing curve points on the CPU, a single pre-allocated index buffer (up to 60,000 entries) is used. The vertex shader derives the segment index and local parameter `t` from the vertex index:

```glsl
float t = float(index % u_segs) / float(u_segs);
uint troco = index / u_segs;
```

Control points are passed as a `vec2` uniform array. For a curve with `N` control points:
- **B-Spline / Catmull-Rom:** `S × (N − 3) + 1` sample points (sliding window of 4, advancing 1 at a time)
- **Bézier:** `S × floor((N − 1) / 3)` sample points (window advances 3 at a time)

### Blending Functions

All three curve types share the same matrix form `C(t) = T · M · P`, with different coefficient matrices:

| Type | Matrix |
|---|---|
| B-Spline | `(1/6) [[-1,3,-3,1],[3,-6,3,0],[-3,0,3,0],[1,4,1,0]]` |
| Catmull-Rom | `(1/2) [[-1,3,-3,1],[2,-5,4,-1],[-1,0,1,0],[0,2,0,0]]` |
| Bézier | `[[-1,3,-3,1],[3,-6,3,0],[-3,3,0,0],[1,0,0,0]]` |

### Control Point Animation

Each control point has an independent velocity computed as a weighted blend:

```
velocity = 0.7 × base_speed + 0.3 × random_offset
```

At each frame, positions are updated using delta-time scaling (`animationSpeed × velocity × elapsed`). When a point would cross a boundary, its velocity component in that axis is reversed.

---

## Dependencies

- [`MV.js`](https://www.cs.unm.edu/~angel/WebGL/7E/Common/) — vector/matrix math utilities (Angel & Shreiner)
- `utils.js` — WebGL setup helpers (Provided by teachers at FCT NOVA)
