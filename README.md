# FalconGL

English · [日本語](README.ja.md)

**High performance. Low footprint.**

FalconGL is an open-source 3D graphics library designed to make efficient use of memory while keeping 3D development simple. It aims to bring smooth 3D rendering to a wide range of devices, from embedded systems to desktop and mobile browsers.

## Vision

### Bring 3D graphics to more devices with fewer resources.

Advances in web graphics have made sophisticated 3D experiences possible in the browser. Yet developers working on embedded devices with limited memory and processing power still have few options.

FalconGL aims to close that gap. We use devices with **256–512 MB of total system RAM** as a design reference and aim to support a wide range of environments with WebGL 2. This memory range is a design target. We have yet to verify compatibility on those devices.

Our goal is to combine the small memory footprint that embedded systems need with the ease of use that web developers expect. Developers should be able to build 3D scenes without having to manage low-level rendering operations or memory allocation themselves.

## Design Philosophy

### Memory First

Memory efficiency guides our design decisions.

- Minimize runtime memory usage.
- Use GPU memory efficiently.
- Avoid keeping redundant copies of data.
- Make memory usage predictable.
- Keep memory usage stable during long-running sessions.

### Lightweight by Design

- Keep the core small and self-contained.
- Let developers include only the modules they need.
- Initialize features only when needed.
- Minimize external dependencies.

### Simple and Intuitive

- Provide a simple, consistent API.
- Keep initial setup to a minimum.
- Support type-safe development.
- Handle low-level rendering and resource management behind the API.

### Framework Agnostic

FalconGL should work independently of any web framework.

- Support direct use from JavaScript and TypeScript.
- Make it easy to add 3D graphics to existing web applications.
- Allow developers to integrate FalconGL with their framework of choice.

### Efficient Rendering

- Reduce CPU and GPU workloads.
- Skip unnecessary rendering work.
- Minimize dynamic memory allocation.
- Share and reuse rendering resources.
- Reduce power consumption.

### Measurable Performance

We aim to measure performance consistently and use the results to guide improvements.

- Build reproducible benchmarks.
- Track memory usage.
- Detect performance regressions.
- Test on physical devices.
- Publish measurement methods and results.

## Use Cases

FalconGL aims to be a general-purpose 3D graphics library. Potential applications include the following.

- Embedded user interfaces
- Automotive displays
- Industrial control panels
- Digital signage
- 3D model viewers
- Real-time data visualization
- Interactive web content
- Games and simulations

## Project Scope

FalconGL focuses on the foundations of 3D rendering.

### Core Features

The planned core covers the following areas.

- 3D math
- Scene management
- Cameras
- Geometry
- Meshes
- Materials
- Textures
- Lighting
- Rendering
- Resource management
- Memory usage monitoring

### Extensibility

To keep the core lightweight, we are considering separate, optional modules for the following features.

- 3D model loaders
- Animation
- Particle systems
- Post-processing
- Advanced lighting
- Debugging tools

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

FalconGL is licensed under the MIT License.
