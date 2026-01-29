# Benchmark / performance

Mapping from the Android **benchmark** module (Baseline Profile + Macrobenchmark) to web performance practices.

## Android `benchmark/build.gradle.kts` (module config)

- **Namespace**: `io.getstream.whatsappclone.benchmark`
- **Plugins**: getstream.spotless, **com.android.test** (Android Test / instrumentation test module), kotlin.android
- **defaultConfig**: minSdk 23, targetSdk, **testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"**
- **buildTypes**: **create("benchmark")** — **isDebuggable = true**, **signingConfig = debug**, **matchingFallbacks += "release"**. Benchmark runs against a release-like build (e.g. minification) but signed with debug for local/CI.
- **targetProjectPath = ":app"** — this module **instruments** the **:app** module (the benchmark runs inside the app process).
- **experimentalProperties["android.experimental.self-instrumenting"] = true** — required for Macrobenchmark (self-instrumenting).
- **dependencies**: **androidx.test.runner**, **androidx.test.uiautomator**, **androidx.benchmark.macro**, **androidx.profileinstaller**
- **androidComponents.beforeVariants** — **enabled** only when **buildType == "benchmark"**; other variants are disabled.

On web there is no separate benchmark module or Gradle. Use **npm scripts** (e.g. `npm run build` + Lighthouse CLI), **Lighthouse CI**, or a small Node/Playwright script to run performance tests; no instrumentation runner.

## Android `BaselineProfileGenerator.kt` (Macrobenchmark)

- **@ExperimentalBaselineProfilesApi** — AndroidX Baseline Profiles API (experimental).
- **class BaselineProfileGenerator** — test class that generates a **baseline profile** for profile-guided optimization (PGO).
- **@get:Rule val baselineProfileRule = BaselineProfileRule()** — JUnit rule for collecting the profile.
- **@Test fun startup()** — runs **baselineProfileRule.collectBaselineProfile(packageName = "io.getstream.whatsappclone")** with a block that: **pressHome()**, **startActivityAndWait()**, **device.waitForIdle()**. Records the app’s **startup** journey; the comment notes you can also navigate/scroll through important UI. The generated profile is copied to **app/src/main/baseline-prof.txt** and used by the runtime to pre-compile hot paths.

On web there is no baseline profile or Macrobenchmark. Use **Lighthouse** (Chrome DevTools or CLI), **Chrome DevTools Performance** tab, and **Web Vitals** (LCP, FID/INP, CLS) to measure and optimize startup and critical journeys. Optionally define **performance budgets** (e.g. bundle size, LCP) in CI.

## Android `StartupBenchmark.kt` (Macrobenchmark)

- **ColdStartupBenchmark**, **WarmStartupBenchmark**, **HotStartupBenchmark** — three test classes that extend **AbstractStartupBenchmark(COLD / WARM / HOT)**. Run with **AndroidJUnit4ClassRunner** from Studio to get startup measurements and system traces.
- **AbstractStartupBenchmark(startupMode: StartupMode)** — base class with **MacrobenchmarkRule** and four **@Test** methods:
  - **startupNoCompilation()** — **startup(CompilationMode.None())**
  - **startupBaselineProfileDisabled()** — **startup(CompilationMode.Partial(baselineProfileMode = Disable, warmupIterations = 1))**
  - **startupBaselineProfile()** — **startup(CompilationMode.Partial(baselineProfileMode = Require))**
  - **startupFullCompilation()** — **startup(CompilationMode.Full())**
- **startup(compilationMode)** — **benchmarkRule.measureRepeated(packageName, metrics = [StartupTimingMetric()], compilationMode, iterations = 5, startupMode, setupBlock = { pressHome() }) { startActivityAndWait() }**. Measures startup time under different compilation (None, baseline off, baseline on, full) and startup state (cold/warm/hot).

On web there is no Macrobenchmark or CompilationMode. To approximate **cold** vs **warm** startup: run **Lighthouse** or **Chrome DevTools Performance** with a **cold** load (e.g. empty cache + hard reload) and a **warm** load (reload without clearing cache). Repeat runs (e.g. 5 iterations) and average **FCP** / **LCP** / **TTI**; optionally use **Lighthouse CI** or a script to automate.

## Web equivalent

| Android (benchmark) | Web (WhatsChat) |
|--------------------|-----------------|
| BaselineProfileRule + collectBaselineProfile | **Lighthouse** (Performance, Best practices); **Chrome DevTools** → Performance (record load + interaction). |
| startup() journey (startActivityAndWait, waitForIdle) | Measure **First Contentful Paint (FCP)**, **Largest Contentful Paint (LCP)**, **Time to Interactive (TTI)** on app load; optionally record a custom “critical path” (e.g. verify → chat list). |
| baseline-prof.txt (PGO) | No direct equivalent; optimize via code splitting, lazy loading, and caching so critical path stays small. |
| Navigate/scroll in profile block | Use Lighthouse user flows or Performance panel to record navigation (e.g. open chat, scroll list) and identify bottlenecks. |

## This app

- **Measure**: Run **Lighthouse** (npm script or Chrome DevTools) on the production or staging build; track **LCP**, **FID/INP**, **CLS** (e.g. with **web-vitals** or **Report Web Vitals**).
- **Optimize startup**: Lazy-load routes (React.lazy + Suspense), minimize main-bundle size, ensure auth/chat list render quickly.
- **Optional**: Add a **benchmark** script (e.g. Lighthouse CI or a small Node script that opens the app and records Web Vitals) and document it here.
