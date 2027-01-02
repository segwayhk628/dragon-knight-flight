# 3D Game Development Playbook (@Jackmudr × @KanaWorks_AI)

Reference posts:
- https://x.com/Jackmudr/status/2139051700703105264
- https://x.com/KanaWorks_AI/status/2138845191582908785

## 8-Step Senior 3D Technical Artist Protocol
1. Water optics: reflections, refraction, depth-based color absorption, animated waves, caustics, shore/wake foam, and specular highlights (no flat single-color water).
2. Lighting & shadows: direct light, hemisphere bounce ambient, dynamic shadows, contact shadows, and off-camera shadow casters (e.g., unseen 3,060-leaf tree casting swaying komorebi shadows).
3. Asset & material variation: per-plank/building/rock/foliage variation in shape, wear, material, and color; continuous world-space stains/wetness bridging seams.
4. Asynchronous phase-offset motion: randomized wind/wave/particle phases so nothing moves in unison.
5. Restrained cinematic post-processing: DoF, ACES tone mapping, bloom, and atmospheric haze — never use heavy blur to hide weak modeling.
6. Selective dependencies from the 15 OSS stack (Three.js, postprocessing, webgl-noise, three.quarks, lil-gui, React Three Fiber, Drei, camera-controls, Tween.js, Rapier, three-mesh-bvh, Howler.js, glTF Transform, stats.js, Playwright).
7. Same-camera visual & performance regression loop: save screenshot + FPS + memory baseline before every edit; verify at identical camera coordinates after every single optimization.
8. 1080p @ 60 FPS target with Instanced Rendering, LOD, Frustum Culling, and asset compression (`glTF Transform`). Every visual effect independently toggleable; implement, test, and verify ONE item at a time.
