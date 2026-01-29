# Build performance and config

Mapping from the Android **build-logic** (Gradle properties and settings) to web build practices.

## Android `build-logic/settings.gradle.kts`

- **enableFeaturePreview("TYPESAFE_PROJECT_ACCESSORS")** — Gradle feature for **type-safe project accessors** (e.g. `project(":core:model")` with a typed API).
- **dependencyResolutionManagement** — central dependency resolution:
  - **repositories**: **google()**, **mavenCentral()** — where dependencies are resolved.
  - **versionCatalogs**: **create("libs")** from **files("../gradle/libs.versions.toml")** — dependency **versions** and aliases live in **libs.versions.toml** (version catalog); modules reference **libs.androidx.room.runtime** etc.
- **include(":convention")** — includes the **:convention** project (shared build-logic / convention plugins applied across modules).

On web there is no Gradle or settings.gradle.kts. **Dependencies** and **versions** are in **package.json** (and **package-lock.json** or **yarn.lock**); there is no version catalog—list deps and versions in package.json. **Shared config** (e.g. ESLint, TypeScript, Prettier) lives in root config files or a shared package; no convention plugin—use **extends** or **presets** in configs.

## Android `build-logic/convention/build.gradle.kts` (convention plugins)

- **plugins { `kotlin-dsl` }** — convention plugins are written in Kotlin DSL.
- **group** = `"io.getstream.whatsappclone.buildlogic"`; **java** compatibility = 17.
- **dependencies** — **compileOnly**: **android.gradlePlugin**, **kotlin.gradlePlugin**, **spotless.gradlePlugin** (plugins use these at build time without bundling).
- **gradlePlugin { plugins { ... } }** — registers the **convention plugins** that app modules apply:
  - **getstream.android.application.compose** → AndroidApplicationComposeConventionPlugin
  - **getstream.android.application** → AndroidApplicationConventionPlugin
  - **getstream.android.library.compose** → AndroidLibraryComposeConventionPlugin
  - **getstream.android.library** → AndroidLibraryConventionPlugin
  - **getstream.android.feature** → AndroidFeatureConventionPlugin
  - **getstream.android.hilt** → AndroidHiltConventionPlugin
  - **getstream.spotless** → SpotlessConventionPlugin

Each app module uses `id("getstream.android.library")`, `id("getstream.spotless")`, etc., so shared config (Android SDK, Compose, Hilt, Spotless) is centralized in the convention plugins. On web there are no Gradle convention plugins. **Shared config** is in root **package.json** (scripts, engines), **tsconfig.json**, **.eslintrc** / **eslint.config.js**, **.prettierrc**, **postcss.config.js**, etc.; all packages/apps in the repo use these by default or via **extends**. No plugin registry—just config files and npm scripts.

## Android `buildSrc/build.gradle.kts`

- **repositories { mavenCentral() }** — **buildSrc** resolves its dependencies from Maven Central.
- **plugins { `kotlin-dsl` }** — applies the **Kotlin DSL** plugin so **buildSrc** is built with Kotlin; any `.kt` files in buildSrc are compiled and available to the main project’s build scripts.

**buildSrc** is a special Gradle directory: it is compiled **before** the main build and its output is on the classpath of every project. It’s used for shared build logic (custom tasks, helpers, or simple convention code) written in Kotlin. Projects may use **buildSrc** alongside or instead of **build-logic** (convention plugins). On web there is no **buildSrc**; **shared build/config** lives in root config files (**package.json**, **tsconfig.json**, **eslint.config.js**, **vite.config.ts**, etc.), in a **shared config package** (e.g. **eslint-config-***, **@company/tsconfig**), or in **scripts/** (e.g. **scripts/build.js**). No separate “pre-compiled build module”—the bundler and Node read config and scripts directly.

| Android (buildSrc) | Web (WhatsChat) |
|--------------------|-----------------|
| buildSrc compiled first, on classpath | Root **package.json** scripts and config files; **import** or **extends** in configs (e.g. **tsconfig extends**, **eslint extends**). |
| kotlin-dsl in buildSrc | **TypeScript** / **JavaScript** in config files (e.g. **vite.config.ts**, **postcss.config.js**); no Gradle Kotlin DSL. |
| mavenCentral() for buildSrc deps | **npm** installs devDependencies used by configs/scripts; no separate “buildSrc” dependency set. |

## Android `buildSrc/src/main/kotlin/Configurations.kt` (shared version & SDK constants)

- **object Configurations** — Kotlin object in **buildSrc** so all Gradle build scripts can reference the same **compileSdk**, **targetSdk**, **minSdk**, and **app version** without duplicating values.
- **Constants**: **compileSdk = 34**, **targetSdk = 34**, **minSdk = 21**; **majorVersion**, **minorVersion**, **patchVersion** (e.g. 1, 0, 4); **versionName** = `"$majorVersion.$minorVersion.$patchVersion"` (e.g. `"1.0.4"`); **versionCode** = 5 (integer for Android store).

So **Configurations** is the single source of truth for SDK levels and app version in the Android build; app/build scripts use `Configurations.compileSdk`, `Configurations.versionName`, etc. On web there is no buildSrc object; **app version** lives in **package.json** **"version"** (e.g. `"1.0.4"`); **SDK levels** don't apply—use **browserslist** and **tsconfig.json** **target** for environment targets. To expose version to the app at runtime, use **import package.json** or **process.env** (e.g. **Vite** `define` or **REACT_APP_VERSION**).

| Android (Configurations.kt) | Web (WhatsChat) |
|----------------------------|-----------------|
| compileSdk / targetSdk / minSdk | No SDK on web; **browserslist** (or **.browserslistrc**) and **tsconfig.json** **target** / **lib** define targets. |
| versionName (1.0.4), versionCode (5) | **package.json** **"version"** (e.g. `"1.0.4"`); **versionCode** has no direct equivalent—use CI build number or omit. |
| Single object in buildSrc | **package.json** for version; optional **src/config/version.ts** or **define** in bundler to expose version to the app. |

## Android `convention/.../AndroidApplicationComposeConventionPlugin.kt` (example)

- **class AndroidApplicationComposeConventionPlugin : Plugin&lt;Project&gt;** — Gradle convention plugin; applied when a module uses **id("getstream.android.application.compose")**.
- **apply(target: Project)** — (1) **pluginManager.apply("com.android.application")** — applies the Android **application** plugin; (2) **extensions.getByType&lt;BaseAppModuleExtension&gt;()** — gets the app module extension; (3) **configureAndroidCompose(extension)** — runs shared Compose config (e.g. Compose BOM, compiler options) on that extension.

So one plugin id gives you **Android application** + **Compose** config. On web there is no equivalent plugin class; the **app** is built by the bundler (Webpack/Vite) using root **package.json**, **tsconfig.json**, and other config files; “Compose” has no direct parallel—React and the chosen toolchain are configured via those files and dependencies.

## Android `convention/.../AndroidApplicationConventionPlugin.kt` (application base)

- **class AndroidApplicationConventionPlugin : Plugin&lt;Project&gt;** — applied when a module uses **id("getstream.android.application")** (base app plugin without Compose).
- **apply(target: Project)** — (1) **pluginManager.apply("com.android.application")** and **apply("org.jetbrains.kotlin.android")** — applies Android **application** and **Kotlin Android** plugins; (2) **extensions.configure&lt;BaseAppModuleExtension&gt;** — **configureKotlinAndroid(this)** (shared Kotlin/Android config) and **defaultConfig.targetSdk = 32**.

So **getstream.android.application** gives: Android application + Kotlin Android + shared Kotlin/Android config + targetSdk. The **Compose** variant (AndroidApplicationComposeConventionPlugin) adds Compose on top. On web there is no plugin; the app entry and toolchain (React, TypeScript, bundler) are defined in **package.json**, **tsconfig.json**, and bundler config.

## Android `convention/.../AndroidFeatureConventionPlugin.kt` (feature modules)

- **class AndroidFeatureConventionPlugin : Plugin&lt;Project&gt;** — applied when a **feature** module (e.g. chat, calls, status) uses **id("getstream.android.feature")**.
- **apply(target: Project)** — (1) **pluginManager.apply("com.android.library")** and **apply("org.jetbrains.kotlin.android")** — applies Android **library** and **Kotlin Android**; (2) **extensions.getByType&lt;VersionCatalogsExtension&gt;().named("libs")** — gets the version catalog; (3) **dependencies { add("implementation", project(":core:designsystem")), project(":core:navigation"), project(":core:uistate"), project(":core:data"), libs.findLibrary("kotlinx.coroutines.android") }** — adds standard feature deps: **core:designsystem**, **core:navigation**, **core:uistate**, **core:data**, and **kotlinx.coroutines.android**.

So feature modules get library + Kotlin + design system, navigation, uistate, data, and coroutines in one plugin. On web there are no Gradle feature modules; "features" are folders (e.g. **components/Chat**, **components/Calls**) that **import** from **designsystem**, **navigation**, **types** (uistate), **store** / **services** (data). No plugin—just ES modules and path aliases (e.g. `@/designsystem`).

## Android `convention/.../AndroidHiltConventionPlugin.kt` (Hilt DI)

- **class AndroidHiltConventionPlugin : Plugin&lt;Project&gt;** — applied when a module uses **id("getstream.android.hilt")**.
- **apply(target: Project)** — (1) **pluginManager.apply("com.google.devtools.ksp")** — applies **KSP** (Kotlin Symbol Processing) for Hilt code generation; (2) **val libs = extensions.getByType&lt;VersionCatalogsExtension&gt;().named("libs")** — gets the version catalog; (3) **dependencies { add("implementation", libs.findLibrary("hilt.android")), add("implementation", libs.findLibrary("androidx.hilt.navigation.compose")), add("ksp", libs.findLibrary("hilt.compiler")) }** — adds **Hilt Android**, **Hilt Navigation Compose**, and **Hilt compiler** (ksp).

So **getstream.android.hilt** gives: KSP + Hilt runtime + Hilt Navigation Compose + Hilt compiler. On web there is no Hilt; **dependency injection** is done via **React context** (e.g. **AuthProvider**, **SocketProvider**, **NavigatorProvider**) and **Redux** (store, useAppSelector, useAppDispatch). No convention plugin—contexts and store are used directly in components.

## Android `convention/.../AndroidLibraryComposeConventionPlugin.kt` (library + Compose)

- **class AndroidLibraryComposeConventionPlugin : Plugin&lt;Project&gt;** — applied when a **library** module (e.g. core:designsystem, core:data) uses **id("getstream.android.library.compose")**.
- **apply(target: Project)** — (1) **pluginManager.apply("com.android.library")** — applies Android **library** plugin; (2) **extensions.getByType&lt;LibraryExtension&gt;()** — gets the library extension; (3) **configureAndroidCompose(extension)** — runs the same shared Compose config (e.g. Compose BOM, compiler) as in the application Compose plugin, but for a library.

So **getstream.android.library.compose** gives: Android library + Compose for library modules (e.g. designsystem, navigation). The **application** Compose plugin (AndroidApplicationComposeConventionPlugin) does the same for the app module. On web there are no Gradle library modules; "libraries" are folders (e.g. **designsystem**, **navigation**, **types**) consumed via **import**; no Compose—React and CSS are configured in the app/bundler.

## Android `convention/.../io/getstream/whatsappclone/AndroidCompose.kt` (shared Compose config)

- **configureAndroidCompose(commonExtension)** — internal helper used by **AndroidApplicationComposeConventionPlugin** and **AndroidLibraryComposeConventionPlugin** to apply the same Compose setup to any **CommonExtension** (app or library).
- **Behavior**: (1) Gets version catalog **libs**; (2) **buildFeatures { compose = true }**; (3) **composeOptions { kotlinCompilerExtensionVersion = libs.androidxComposeCompiler }**; (4) **kotlinOptions { freeCompilerArgs += buildComposeMetricsParameters() }** so optional Compose compiler metrics/reports are controlled by Gradle properties.
- **buildComposeMetricsParameters()** — builds a list of **-P** compiler args: if **enableComposeCompilerMetrics=true**, adds **metricsDestination=build/compose-metrics**; if **enableComposeCompilerReports=true**, adds **reportsDestination=build/compose-reports**. These let developers opt in to Compose compiler metrics and stability reports at build time.

So all Compose modules share one **compiler version** (from the catalog) and optional **metrics/reports** via properties. On web there is no Compose compiler; **React/JSX** is compiled by **TypeScript** (tsconfig.json **jsx**) or **Babel**; there is no separate “compiler extension version” to centralize—React version is in **package.json**. **Metrics/reports** have no direct parallel; you can use **React DevTools**, **Webpack Bundle Analyzer**, or **Lighthouse** for build/runtime insights instead of compiler-generated metrics.

| Android (AndroidCompose.kt) | Web (WhatsChat) |
|-----------------------------|-----------------|
| kotlinCompilerExtensionVersion from libs | **React** and **@types/react** versions in **package.json**; **tsconfig.json** **jsx** (e.g. `"react-jsx"`) for JSX transform. |
| enableComposeCompilerMetrics / Reports | No compiler metrics; use **source-map-explorer**, **webpack-bundle-analyzer**, or **Lighthouse** for bundle/performance reports. |
| buildFeatures.compose = true | React is always “on” where JSX/TSX is used; no feature flag. |

## Android `convention/.../io/getstream/whatsappclone/KotlinAndroid.kt` (shared Kotlin/Android config)

- **configureKotlinAndroid(commonExtension)** — internal helper used by **AndroidApplicationConventionPlugin** and **AndroidLibraryConventionPlugin** to apply shared **Kotlin + Android** options to any **CommonExtension** (app or library).
- **Behavior**: (1) **compileSdk = 33**; (2) **defaultConfig { minSdk = 21 }**; (3) **compileOptions**: **sourceCompatibility** / **targetCompatibility = JavaVersion.VERSION_17**, **isCoreLibraryDesugaringEnabled = true**; (4) **lint { abortOnError = false }**; (5) **kotlinOptions**: **allWarningsAsErrors** from project property (default false), **freeCompilerArgs** with opt-ins (**RequiresOptIn**, **ExperimentalCoroutinesApi**, **ExperimentalPagerApi**, **ExperimentalMaterial3Api**, **ExperimentalLifecycleComposeApi**), **jvmTarget = "17"**; (6) **dependencies**: **coreLibraryDesugaring** with **android.desugarJdkLibs** from version catalog.
- **kotlinOptions(block)** — extension on **CommonExtension** to configure **KotlinJvmOptions** via **ExtensionAware** (used so **kotlinOptions** is available on the common extension).

So all app/library modules share **compileSdk**, **minSdk**, **Java 17**, **desugaring**, **lint** behavior, and **Kotlin** opt-ins / JVM target in one place. On web there is no Gradle CommonExtension; **language level** and **target** are in **tsconfig.json** (**target**, **lib**, **strict**); **lint** is **ESLint** (e.g. **eslintConfig** in package.json or **maxWarnings** / fail in CI); **polyfills** (desugaring equivalent) are handled by the bundler (e.g. **core-js**, **@babel/preset-env**) or **browserslist**.

| Android (KotlinAndroid.kt) | Web (WhatsChat) |
|----------------------------|-----------------|
| compileSdk 33, minSdk 21 | No SDK; **browserslist** (in package.json or **.browserslistrc**) and **target** in **tsconfig.json** (e.g. **ES2020**) define supported environments. |
| Java 17, jvmTarget "17" | **tsconfig.json**: **target** (e.g. `"ES2020"`), **lib** (e.g. `["ES2020","DOM"]`); **module** for module output. |
| coreLibraryDesugaring (desugarJdkLibs) | **Polyfills**: **core-js**, **@babel/preset-env** with **useBuiltIns**, or bundler injects polyfills for older browsers; no “desugaring” flag. |
| lint abortOnError = false | **ESLint**: **maxWarnings** or **failOnError** in config/CLI; CI script can run **eslint --max-warnings 0** to fail on lint errors. |
| allWarningsAsErrors (property) | **TypeScript**: **noImplicitAny**, **strict**; **ESLint**: **error** vs **warn**; no single “warnings as errors” property—use TS strict + ESLint rules. |
| freeCompilerArgs opt-ins | No Kotlin opt-ins; **TypeScript** uses **strict**, **skipLibCheck**; experimental APIs are enabled by dependency/version, not compiler flags. |

## Android `convention/.../AndroidLibraryConventionPlugin.kt` (library base)

- **class AndroidLibraryConventionPlugin : Plugin&lt;Project&gt;** — applied when a **library** module uses **id("getstream.android.library")** (base library plugin without Compose).
- **apply(target: Project)** — (1) **pluginManager.apply("com.android.library")** and **apply("org.jetbrains.kotlin.android")** — applies Android **library** and **Kotlin Android** plugins; (2) **extensions.configure&lt;LibraryExtension&gt;** — **configureKotlinAndroid(this)** (shared Kotlin/Android config) and **defaultConfig.targetSdk = 32**.

So **getstream.android.library** gives: Android library + Kotlin Android + shared Kotlin/Android config + targetSdk. The **Compose** variant (AndroidLibraryComposeConventionPlugin) adds Compose. This is the library counterpart to **AndroidApplicationConventionPlugin** (application). On web there is no plugin; library-style code lives in folders (e.g. **designsystem**, **types**) and is consumed via **import**; toolchain (TypeScript, bundler) is configured at the app root.

## Android `convention/.../SpotlessConventionPlugin.kt` (format & license)

- **class SpotlessConventionPlugin : Plugin&lt;Project&gt;** — applied when a module uses **id("getstream.spotless")**; centralizes **code formatting** and **license headers**.
- **apply(target: Project)** — (1) **pluginManager.apply("com.diffplug.spotless")** — applies the **Spotless** plugin; (2) **extensions.configure&lt;SpotlessExtension&gt;** — configures:
  - **Kotlin**: **target("**/\*.kt")**, **targetExclude("**/build/**/\*.kt")**; **ktlint()** with experimental rules, **android = true**, **indent_size = 2**, **continuation_indent_size = 2**; **licenseHeaderFile(rootProject.file("$rootDir/spotless/copyright.kt"))** so every `.kt` file gets the same license header.
  - **KTS**: **format("kts")** — **target("**/\*.kts")**, **targetExclude("**/build/**/\*.kts")**; **licenseHeaderFile(..., "(^(?![\\/ ]\\*).*$)")** so the first non–block-comment line is where the license is applied.
  - **XML**: **format("xml")** — **target("**/\*.xml")**, **targetExclude("**/build/**/\*.xml")**; **licenseHeaderFile(..., "(<[^!?])")** so the first tag that isn’t `<!--` or `<?xml` gets the header.

So **getstream.spotless** gives: one convention for formatting (ktlint for Kotlin) and consistent license headers for `.kt`, `.kts`, and `.xml`. On web there is no Spotless; **formatting** is usually **Prettier** (`.prettierrc`, `prettier --write`), **linting** is **ESLint** (`.eslintrc` / `eslint.config.js`); **license headers** can be enforced with **eslint-plugin-header** or **prettier-plugin-license** (or a small script), with a shared header file (e.g. `spotless/copyright.js`) if desired.

| Android (Spotless) | Web (WhatsChat) |
|--------------------|-----------------|
| Spotless + ktlint for `**/*.kt` | **Prettier** for `**/*.{ts,tsx,js,jsx,css,json}`; **ESLint** for style/quality (e.g. `client/package.json` **eslintConfig**) |
| `targetExclude("**/build/**")` | **.prettierignore** / **.eslintignore** (e.g. `node_modules`, `build`, `dist`) |
| ktlint indent 2, continuation 2 | **Prettier**: `tabWidth: 2`, **semi**, **singleQuote** (or match Android style in config) |
| licenseHeaderFile per format | **eslint-plugin-header** with a **copyright** rule, or **prettier-plugin-license**; optional **spotless/copyright.js** (or `.txt`) as single source of header |

## Android `.editorconfig` (editor / code style)

- **root = true** — This is the root config; don’t inherit from parent directories.
- **[*]** — Applies to all files.
- **charset = utf-8** — Use UTF-8 encoding.
- **end_of_line = lf** — Use LF line endings (Unix-style).
- **indent_size = 2**, **indent_style = space** — 2 spaces per indent, spaces not tabs.
- **max_line_length = 100** — Prefer lines ≤ 100 chars (often enforced by formatters/linters).
- **insert_final_newline = true** — Ensure file ends with a newline.
- **trim_trailing_whitespace = true** — Remove trailing spaces on lines.

So the Android repo uses **EditorConfig** so all editors (VS Code, JetBrains, etc.) share the same style. On web you use the same **EditorConfig** at repo root; the WhatsChat repo has a root **.editorconfig** with the same settings. Add **.prettierrc** (e.g. **tabWidth: 2**, **printWidth: 100**, **endOfLine: "lf"**) and **.prettierignore** (e.g. **node_modules**, **build**, **dist**) so Prettier matches EditorConfig and Spotless-style formatting.

| Android (.editorconfig) | Web (WhatsChat) |
|-------------------------|-----------------|
| root = true, [*]        | **.editorconfig** at repo root; **client/.prettierrc** and **client/.prettierignore** for Prettier. |
| indent_size = 2, space  | **.prettierrc**: **tabWidth: 2**; **indent_style = space** in .editorconfig. |
| max_line_length = 100   | **.prettierrc**: **printWidth: 100**; ESLint **max-len** optional. |
| end_of_line = lf        | **.prettierrc**: **endOfLine: "lf"**. |
| trim_trailing_whitespace | Prettier trims trailing whitespace by default. |

## Android `build-logic/gradle/wrapper/gradle-wrapper.properties`

- **distributionBase=GRADLE_USER_HOME** — base directory for the Gradle distribution (user home).
- **distributionPath=wrapper/dists** — path under that base where the distribution is unpacked.
- **distributionUrl=...gradle-7.4.2-bin.zip** — URL of the **Gradle distribution**; pins the project to **Gradle 7.4.2** so everyone and CI use the same version.
- **zipStoreBase** / **zipStorePath** — where the wrapper stores the downloaded zip (same base/path as distribution by default).

So the **Gradle Wrapper** ensures a single, reproducible Gradle version (7.4.2) for all builds. On web there is no Gradle Wrapper; the closest is **pinning the Node.js and package-manager version** so builds are reproducible: **.nvmrc** or **.node-version** (Node version), **package.json** **engines** (e.g. **"node": ">=18"**, **"npm": ">=9"**), and **package-lock.json** / **yarn.lock** (exact dependency versions).

| Android (gradle-wrapper.properties) | Web (WhatsChat) |
|-------------------------------------|-----------------|
| distributionUrl (Gradle 7.4.2)      | **.nvmrc** or **.node-version** (e.g. `20`); **package.json** **engines.node** / **engines.npm**. |
| Wrapper script (gradlew)            | **npm** / **yarn** / **pnpm** invocations (e.g. `npm run build`); no wrapper script—use **nvm use** or CI Node setup. |
| Single Gradle version for all      | **package-lock.json** or **yarn.lock** pins dependency versions; **engines** recommends Node/npm range. |

## Android `build-logic/gradle.properties`

- **org.gradle.parallel=true** — run Gradle builds in **parallel** (multiple projects/tasks at once).
- **org.gradle.caching=true** — enable the Gradle **build cache** (reuse task outputs across builds).
- **org.gradle.configureondemand=true** — **configure on demand**: only configure projects that are needed for the requested tasks (faster for large multi-module builds).

These settings speed up Android builds. The web app uses **npm** / **yarn** and a bundler (e.g. **Webpack** via Create React App); there is no direct “gradle.properties” file, but you can mirror the ideas below.

## Web equivalent

| Android (Gradle)              | Web (WhatsChat) |
|------------------------------|-----------------|
| org.gradle.parallel=true    | **Parallel tasks**: npm scripts that run multiple jobs (e.g. `npm run build -- --parallel` if supported, or `concurrently` for lint + test). Webpack runs loader/plugin work in parallel by default where applicable. |
| org.gradle.caching=true      | **Caching**: **npm** uses its own cache for packages. **Webpack** (and CRA) uses a **cache** (e.g. `cache: { type: 'filesystem' }` in Webpack 5) for faster rebuilds. Ensure the bundler cache is enabled and not cleared unnecessarily. |
| org.gradle.configureondemand | **Lazy / incremental**: Use **code splitting** and **lazy loading** so only needed chunks are built; Webpack’s incremental build only rebuilds changed modules. No “configure on demand” flag; the bundler’s incremental behavior is the equivalent. |

## Android `.github/dependabot.yml` (dependency updates)

- **version: 2** — Dependabot config format version.
- **updates:** — List of ecosystems to monitor.
- **package-ecosystem: "gradle"** — Dependabot checks **Gradle** manifests (build files, libs.versions.toml) for dependency updates.
- **directory: "/"** — Root directory where the package manifests live.
- **schedule: interval: "daily"** — Check for updates once per day.
- **open-pull-requests-limit: 10** — Cap of 10 open Dependabot PRs for this ecosystem.

So the Android repo uses **Dependabot** to open PRs for Gradle dependency updates on a daily schedule. On web you use the same **Dependabot** with **package-ecosystem: "npm"** (and optionally **"github_actions"** for workflow updates); set **directory** to **"/"** for a single package.json, or add separate entries for **"/client"** and **"/server"** in a monorepo.

| Android (dependabot.yml) | Web (WhatsChat) |
|---------------------------|-----------------|
| package-ecosystem: "gradle" | **package-ecosystem: "npm"** for **package.json** (client, server, or root); **"github_actions"** for **.github/workflows/** |
| directory: "/" | **"/"** if one package.json at root; **"/client"**, **"/server"** if monorepo with multiple package.json files. |
| schedule: interval: "daily" | Same: **interval: "daily"** (or **"weekly"**). |
| open-pull-requests-limit: 10 | Same; apply per ecosystem or globally. |

## Android `.github/workflows/android.yml` (CI)

- **name: Android CI** — Workflow name.
- **on: push / pull_request branches: [ main ]** — Runs on push and pull requests targeting **main**.
- **jobs.build** — Single job **build**; **runs-on: ubuntu-latest**.
- **Steps**: (1) **actions/checkout@v2** — check out repo; (2) **actions/setup-java@v1** — set up JDK (distribution **adopt**, **java-version: 17**); (3) **actions/cache@v2** — cache **~/.gradle/caches** and **~/.gradle/wrapper**, key `${{ runner.os }}-gradle-${{ hashFiles('**/*.gradle*') }}`, **restore-keys** for fallback; (4) **chmod +x ./gradlew** — make wrapper executable; (5) **./gradlew build** — run Gradle build.

So the Android repo uses **GitHub Actions** to build on every push/PR to **main**, with JDK 17 and Gradle cache for faster runs. On web you use the same **GitHub Actions** pattern: **actions/checkout**, **actions/setup-node** (with **node-version** and **cache: 'npm'**), **actions/cache** for **node_modules** (or rely on **setup-node** cache), then **npm ci** and **npm run build** (or **npm run test**). No JDK or gradlew; use **npm**/ **yarn** and your bundler.

| Android (android.yml) | Web (WhatsChat) |
|------------------------|-----------------|
| setup-java (JDK 17) | **actions/setup-node** with **node-version** (e.g. `'20'`) and **cache: 'npm'** (or **'yarn'**). |
| Cache ~/.gradle/caches, wrapper | **actions/cache** for **node_modules** (key from **package-lock.json** hash) or **setup-node** built-in cache. |
| chmod +x ./gradlew; ./gradlew build | **npm ci** then **npm run build** (and optionally **npm run test**, **npm run lint**). |
| Single job "build" | Same; add jobs for **lint**, **test**, **e2e** if desired; monorepo may have **client** and **server** build steps. |

## Android `app/build.gradle.kts` (application module)

- **plugins** — Applies convention plugins: **getstream.android.application**, **getstream.android.application.compose**, **getstream.android.hilt**, **getstream.spotless**, **kotlin-parcelize**, **dagger.hilt.android.plugin**. So the app gets Android application + Compose + Hilt + Spotless + Parcelize + Hilt plugin in one place.
- **android** block: **namespace** = `"io.getstream.whatsappclone"`; **compileSdk** / **defaultConfig** (applicationId, minSdk, targetSdk, versionCode, versionName) from **Configurations**; **packagingOptions** to exclude META-INF licenses; **buildTypes** with **benchmark** (debuggable, debug signing, matchingFallbacks release) for the benchmark module.
- **dependencies** — **implementation(project(...))** for **core:designsystem**, **core:navigation**, **core:data**; **features:camera**, **features:chats**, **features:status**, **features:calls**; **libs.*** for AppCompat, Compose (activity, runtime, tooling, preview, constraintlayout), Startup, Landscapist Glide, Accompanist pager/indicator, Stream log.

So the **app** module is the single Android application; it pulls in all core and feature modules and external libs. On web there is no single “app” Gradle module; the **client** (React app) is the equivalent: **package.json** lists **dependencies** (React, Redux, router, UI libs) and **scripts** (build, start); **import** from **designsystem**, **navigation**, **types**, **store**, and feature folders (Chat, Calls, Status, etc.) instead of **project(":core:...")**. **namespace** / **applicationId** have no direct parallel; **version** is in **package.json**. **buildTypes** (debug/release/benchmark) map to **NODE_ENV** or **Vite** modes.

| Android (app/build.gradle.kts) | Web (WhatsChat) |
|--------------------------------|-----------------|
| plugins (application, compose, hilt, spotless) | No Gradle plugins; **package.json** scripts and **tsconfig.json**; React/Redux/router configured via deps and code. |
| implementation(project(":core:...")) | **import** from **src/designsystem**, **src/navigation**, **src/types**, **src/store** (path aliases or relative paths). |
| implementation(project(":features:...")) | **import** from **src/components/Chat**, **src/components/Calls**, **src/components/Status**, **src/components/Camera**, etc. |
| implementation(libs.*) | **package.json** **dependencies**: **react**, **react-dom**, **react-router-dom**, **@reduxjs/toolkit**, UI libs, etc. |
| defaultConfig versionCode, versionName | **package.json** **"version"** (e.g. `"1.0.4"`). |
| buildTypes (debug, release, benchmark) | **NODE_ENV** (development/production); **Vite** or CRA **mode**; optional **benchmark** script or env. |

## Android `app/.../MainActivity.kt` (app entry point)

- **@AndroidEntryPoint** — Hilt injects dependencies into this Activity.
- **class MainActivity : ComponentActivity()** — Single Activity that hosts the whole app; no fragments, just Compose.
- **@Inject lateinit var appComposeNavigator: AppComposeNavigator** — Navigator provided by Hilt; used for navigation from the root.
- **onCreate**: **setContent { WhatsAppCloneMain(appComposeNavigator) }** — Sets the Compose root to **WhatsAppCloneMain** and passes the navigator so the UI tree can navigate.

So **MainActivity** is the Android entry: one Activity, Hilt for DI, Compose root **WhatsAppCloneMain** with the shared **AppComposeNavigator**. On web there is no Activity; the equivalent is the **React** entry: **index.tsx** creates the root (e.g. **ReactDOM.createRoot**), wraps with **Provider** (Redux) and **StrictMode**, and renders **App**; **App.tsx** is the root component (like **WhatsAppCloneMain**) and wires **Router**, **NavigatorProvider**, **AuthProvider**, **SocketProvider**, **WhatsAppThemeProvider**, and **Routes**. The **navigator** is provided by **NavigatorProvider** (context), not Hilt injection.

| Android (MainActivity.kt) | Web (WhatsChat) |
|---------------------------|-----------------|
| MainActivity onCreate, setContent | **index.tsx**: **createRoot**, **Provider(store)**, **App**; **App.tsx** is the root component. |
| WhatsAppCloneMain(appComposeNavigator) | **App.tsx**: **WhatsAppThemeProvider** → **AuthProvider** → **Router** → **NavigatorProvider** → **Routes** (VERIFY, HOME, PROFILE, etc.). |
| @Inject AppComposeNavigator | **NavigatorProvider** / **useNavigator()** in **navigation/NavigatorContext.tsx**; no Hilt—React context. |
| Single ComponentActivity | Single **index.html** root div + **App**; no Activity lifecycle—React handles mount/update/unmount. |

## Android `app/.../WhatsApp.kt` (Application class)

- **@HiltAndroidApp** — Marks this **Application** as the Hilt entry point; Hilt generates the **ApplicationComponent** and the app-wide dependency container. All **@AndroidEntryPoint** activities and other Hilt-injected types use this component.
- **class WhatsApp : Application()** — Custom **Application** subclass; body is empty—the only role is to carry **@HiltAndroidApp**. This class is referenced in **AndroidManifest.xml** as **android:name=".WhatsApp"** so it runs when the process starts.

So **WhatsApp** is the process-wide Android entry that enables Hilt for the whole app. On web there is no **Application** class; the process-wide entry is the **JS entry file** (e.g. **index.tsx**) that runs when the page loads: it creates the React root, wraps with **Provider** (Redux) and any app-wide context providers, and renders **App**. There is no Hilt—app-wide “injection” is done via **React context** (AuthProvider, SocketProvider, NavigatorProvider) and **Redux** store, all set up in the entry/root component tree.

| Android (WhatsApp.kt) | Web (WhatsChat) |
|------------------------|-----------------|
| @HiltAndroidApp, Application | No Application class; **index.tsx** is the entry: **createRoot**, **Provider(store)**, **App**. |
| Process-wide DI container | **Redux** store + **React context** providers (Auth, Socket, Navigator, Theme) in **App.tsx** / **index.tsx**. |
| android:name in manifest | **index.html** loads the bundle; the bundle’s entry (e.g. **index.tsx**) runs and mounts the app. |

## This app

- **npm**: Package installs are cached by npm/yarn.
- **Bundler**: If using **Create React App** or **Webpack 5**, enable **persistent cache** where available (e.g. set `GENERATE_SOURCEMAP=false` for faster builds; CRA/Webpack 5 can use filesystem cache).
- **CI**: Use **npm ci** and cache `node_modules` (and bundler cache dir if present) in CI to speed up builds; no Gradle properties to set.
