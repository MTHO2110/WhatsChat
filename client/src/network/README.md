# Network layer

Mapping from the Android **core/network** module to the web app.

## Android `core/network` (build.gradle.kts)

- **Namespace**: `io.getstream.whatsappclone.network`
- **Plugins**: getstream.android.library, hilt, spotless, kotlin serialization
- **Dependencies**:
  - `implementation(project(":core:model"))` — depends on core/model (DTOs, types)
  - `api(libs.okhttp.logging)` — OkHttp logging interceptor
  - `api(libs.retrofit.core)` — Retrofit HTTP client
  - `api(libs.retrofit.result.adapter)` — Retrofit Result adapter (e.g. `Result<T>`)
  - `api(libs.retrofit.kotlin.serialization)` — Retrofit + Kotlin serialization
  - `api(libs.kotlinx.serialization.json)` — JSON (de)serialization

## Android `WhatsAppDispatchers.kt` (coroutine dispatcher qualifier)

- **@Dispatcher(val whatsAppDispatchers: WhatsAppDispatchers)** — Hilt **@Qualifier** (RUNTIME) used to inject a specific `CoroutineDispatcher` (e.g. `@Dispatcher(WhatsAppDispatchers.IO) Dispatcher`).
- **enum class WhatsAppDispatchers** — currently **IO**; used so network/disk work runs on `Dispatchers.IO` via Hilt.

On web there is no dispatcher abstraction: all JS runs on the main thread, and async work (e.g. `api.get/post`) uses **Promises** and the event loop; network calls are non-blocking. For CPU-heavy work you could use **Web Workers**; no qualifier or enum is needed.

## Android `di/DispatchersModule.kt` (Hilt)

- **@Module** + **@InstallIn(SingletonComponent::class)** — provides dispatcher bindings at app scope.
- **@Provides** + **@Dispatcher(WhatsAppDispatchers.IO)** — provides **CoroutineDispatcher** = **Dispatchers.IO** when a type requests `@Dispatcher(WhatsAppDispatchers.IO) CoroutineDispatcher` (e.g. in repositories or ViewModels for `withContext(Dispatchers.IO)`).

On web there is no DI module for dispatchers; no equivalent.

## Android `di/NetworkModule.kt` (Hilt)

- **@Module** + **@InstallIn(SingletonComponent::class)** — provides network singletons at app scope.
- **providesNetworkJson(): Json** — @Singleton **Json** (kotlinx.serialization) with **ignoreUnknownKeys = true**; used as the Retrofit converter config.
- **provideRetrofit(networkJson): Retrofit** — @Singleton **Retrofit.Builder** with:
  - **baseUrl** — e.g. gist/sample API URL in the reference app; your app would use the real backend.
  - **addConverterFactory(networkJson.asConverterFactory("application/json"))** — JSON (de)serialization for request/response bodies.
  - **addCallAdapterFactory(ResultCallAdapterFactory.create())** — wraps calls in **Result&lt;T&gt;**.
- **provideWhatsAppUserService(retrofit): WhatsAppUserService** — @Singleton **retrofit.create(WhatsAppUserService)**; the Retrofit service interface is injected where needed.

## Android `service/WhatsAppUserService.kt` (Retrofit interface)

- **interface WhatsAppUserService** — Retrofit service interface; Retrofit implements it; Hilt provides it via **NetworkModule.provideWhatsAppUserService(retrofit)**. Repositories/ViewModels inject **WhatsAppUserService** and call its methods.
- **@GET("RandomPerson.json")** — GET request to **RandomPerson.json** (relative to Retrofit baseUrl; in the reference app that is a gist URL serving sample data).
- **suspend fun fetchWhatsAppUsers(): Result&lt;List&lt;WhatsAppUser&gt;&gt;** — returns **Result&lt;List&lt;WhatsAppUser&gt;&gt;** (Result from ResultCallAdapterFactory; suspend for coroutines). The response body is deserialized with the Json converter from NetworkModule.

On web we do not use that sample API. The equivalent pattern is **`services/userService.ts`**: a module that wraps **api** (Axios) and exposes **getUsers()**, **updateProfile(profileData)** (and other user endpoints) returning **Promise&lt;User[]&gt;** / **Promise&lt;User&gt;** (no Result type; use try/catch). Call **userService.getUsers()** etc. from components or Redux; no interface injection—import the module. The HTTP client itself is **`services/api.ts`** (Axios with baseURL and JSON headers).

## Web equivalent

| Android (core/network)     | Web (WhatsChat)                                      |
|----------------------------|------------------------------------------------------|
| OkHttp + Retrofit          | **Axios** (`client/src/services/api.ts`) — single instance, baseURL, JSON headers |
| OkHttp logging             | DevTools Network tab; optionally `axios.interceptors.request/response` for logging |
| Retrofit Result adapter    | Promises (`.then` / async-await) + try/catch; optional `Result<T>` type in types/ if desired |
| Retrofit + Kotlin serialization | Axios default: request/response body as JSON (`Content-Type: application/json`) |
| kotlinx.serialization.json | Native `JSON.parse` / `JSON.stringify`; Axios serializes/parses automatically |
| core:model dependency      | **types/** (User, AuthUser, etc.); used by API callers and response types |

## This app

- **HTTP client**: `client/src/services/api.ts` — `axios.create({ baseURL: '.../api/v1', headers: { 'Content-Type': 'application/json' } })`. Use `api.get/post/put/delete(...)` or service modules.
- **User API**: `client/src/services/userService.ts` — **getUsers()**, **updateProfile(profileData)**; web equivalent of **WhatsAppUserService** (Retrofit interface).
- **Real-time**: `SocketContext` + Socket.IO (separate from REST; not part of Android core/network).
- **Types**: `client/src/types/` — request/response shapes and domain types (see types/README.md).

To add request/response logging, register Axios interceptors in `api.ts`. To mirror Retrofit’s `Result<T>`, define a `Result` type and wrap API calls in try/catch that return `Result.success(data)` or `Result.failure(error)`.
