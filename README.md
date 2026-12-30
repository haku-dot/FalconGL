# FalconGL

English · [日本語](README.ja.md)

**High performance. Low footprint.**

FalconGL is an open-source 3D graphics library designed to make efficient use of memory while keeping 3D development simple. It aims to bring smooth 3D rendering to a wide range of devices, from embedded systems to desktop and mobile browsers.

## Vision

### Bring 3D graphics to more devices with fewer resources.

Advances in web graphics have made sophisticated 3D experiences possible in the browser. Yet developers working on embedded devices with limited memory and processing power still have few options.

FalconGL aims to close that gap. We use devices with **256–512 MB of total system RAM** as a design reference and aim to support a wide range of environments with WebGL 2.

> **Compatibility** — This memory range is a design target. We have yet to verify compatibility on those devices.

Our goal is to combine the small memory footprint that embedded systems need with the ease of use that web developers expect. Developers should be able to build 3D scenes without having to manage low-level rendering operations or memory allocation themselves.

## Design Philosophy

| Principle | What it means for development |
| --- | --- |
| Memory First | Keep CPU and GPU memory use predictable. Avoid duplicate data and keep usage stable over long sessions. |
| Lightweight by Design | Keep the core small and self-contained. Minimize dependencies and initialize optional modules only when needed. |
| Simple and Intuitive | Provide a consistent, type-safe API with minimal setup. Handle low-level rendering and resource management internally. |
| Framework Agnostic | Support direct use in JavaScript and TypeScript, including existing applications and frameworks. |
| Efficient Rendering | Skip redundant draws, minimize allocations and reuse resources to reduce CPU load, GPU load and power consumption. |
| Measurable Performance | Track memory and regressions with reproducible benchmarks. Test on physical devices and publish methods and results. |

## Use Cases

FalconGL is designed as a general-purpose library.

| Area | Examples |
| --- | --- |
| Embedded interfaces | Automotive displays, industrial control panels, digital signage |
| Visualization | 3D model viewers, real-time data displays |
| Interactive experiences | Web content, games and simulations |

## Project Scope

### Planned core

| Area | Features |
| --- | --- |
| Scenes | 3D math, scene management, cameras |
| Objects | Geometry, meshes, materials, textures |
| Drawing | Lighting and rendering |
| Resources | Resource management and memory usage monitoring |

### Optional modules under consideration

- **Assets and motion** — 3D model loaders and animation
- **Visual effects** — Particle systems, post-processing and advanced lighting
- **Developer tools** — Debugging tools

## Non-Goals

The following are outside the project's primary goals.

- Building a full-scale, integrated game engine
- Bundling a visual editor by default
- Bundling a physics engine by default
- Integrating every feature into the core library

## Project Status

**Early Development**

FalconGL is in the early stages of development. The API, internal architecture, and supported environments may change as the project evolves.

## License

FalconGL is licensed under the [MIT License](LICENSE).
