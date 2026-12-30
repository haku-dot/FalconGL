# Performance evaluation

Initial research targets are a core bundle of at most 10 KiB gzip and an average increase of at most 512 bytes per additional object. Aim for zero temporary allocations from the library during steady rendering. These targets are provisional.

For the object metric, share geometry and material among rotating cubes at 800×480 without textures or antialiasing. Compare 100 and 1,000 objects after warm-up and GC. Divide the difference in used JS heap plus backing storage by 900. Report each component and the median of at least three fresh runs.

Record revision, hardware, browser, GPU backend and workload. Compare before and after under identical conditions. Report peak and retained memory separately. Label GPU estimates explicitly. Track frame times, GC, idle behavior and long-run growth. Do not sum OS process memory with overlapping heap measurements.
