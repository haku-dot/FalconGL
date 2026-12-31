# Performance evaluation

## Provisional targets

| Metric | Target |
| --- | --- |
| Core bundle after gzip | ≤ 10 KiB |
| Average memory increase per additional object | ≤ 512 bytes |
| Temporary allocations by the library during steady rendering | Aim for zero |

## Measure the cost per object

1. Render rotating cubes at 800 × 480 with shared geometry and material. Disable textures and antialiasing.
2. Warm up at 100 objects, run garbage collection and record used JS heap and backing storage.
3. Repeat at 1,000 objects in the same run.
4. Calculate the per-object increase in bytes using the formula below.
5. Repeat the experiment in at least three fresh runs. Report both components and the median per-object increase.

```text
heapDelta    = heap1000 - heap100
storageDelta = backing1000 - backing100
bytesPerObject = (heapDelta + storageDelta) / 900
```

## Report results

Compare revisions under identical conditions.

| Category | Record |
| --- | --- |
| Environment | Revision, hardware, browser, GPU backend and workload |
| Memory | Peak and retained usage separately, plus long-run growth |
| GPU | Label estimates explicitly |
| Runtime | Frame times, garbage collection and idle behavior |

**Avoid double counting.** OS process memory can already include the measured heap. Keep those figures separate.
