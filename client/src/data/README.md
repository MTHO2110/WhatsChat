# Data layer

Mapping from the Android **core/data** module to the web app.

## Android `core/data` (build.gradle.kts)

- **Namespace**: `io.getstream.whatsappclone.data`
- **Plugins**: getstream.android.library, hilt, spotless
- **Dependencies**:
  - `api(project(":core:model"))` — domain/types (WhatsAppUser, etc.)
  - `api(project(":core:network"))` — Retrofit, WhatsAppUserService, dispatchers
  - `api(project(":core:database"))` — local persistence (e.g. Room)

The **data** layer typically contains **repositories** (and optionally use cases) that combine **remote** (network) and **local** (database) data. ViewModels/screens depend on repositories; Hilt injects them.

## Android `coroutines/WhileSubscribedOrRetained.kt` (SharingStarted)

- **object WhileSubscribedOrRetained : SharingStarted** — custom **SharingStarted** strategy for Kotlin Flow (e.g. used with **stateIn** / **shareIn**). Controls when the shared upstream flow is started or stopped based on subscriber count.
- **command(subscriptionCount: StateFlow&lt;Int&gt;): Flow&lt;SharingCommand&gt;** — if **count &gt; 0** → emit **START**; if **count == 0** → wait one frame via **Choreographer.postFrameCallback** + **Handler** (to avoid stopping too eagerly), then emit **STOP**. The one-frame delay keeps the shared flow **retained** across configuration changes (e.g. rotation): when the last subscriber disappears briefly, a new one often attaches before STOP is emitted.
- **dropWhile** / **distinctUntilChanged** — only emit meaningful START/STOP transitions.

On web we don't have Kotlin Flow or SharingStarted. **Redux** store is always active; components subscribe via **useSelector** and the store holds state. There is no “subscription count” that briefly drops to zero on navigation/config change, so no equivalent strategy is needed. If you implement a shared observable (e.g. RxJS or a cached fetch hook), you could add a “keep cache briefly after last subscriber” timeout to mimic retention; that is optional.

## Android `di/DataModule.kt` (Hilt)

- **@Module** + **@InstallIn(SingletonComponent::class)** — provides data-layer bindings at app scope.
- **@Binds** — binds **CallHistoryRepositoryImpl** as the implementation of **CallHistoryRepository** (interface). When a type requests **CallHistoryRepository**, Hilt injects **CallHistoryRepositoryImpl**.

On web there is no DI module for repositories. Call history is loaded in **CallsList** (or a similar component) via **api.get('/calls')** and stored with **dispatch(setCallHistory(...))** in **callsSlice**. The slice + component (or a small **services/callService.ts** if you extract the fetch) is the equivalent of **CallHistoryRepository**; no interface or binding.

## Android `model/Mappers.kt` (Entity → Model)

- **fun WhatsAppUserEntity.toModel(): WhatsAppUser** — extension that maps **WhatsAppUserEntity** (core:database Room entity) to **WhatsAppUser** (core:model domain type). Used when reading from the database and exposing data to the rest of the app (repositories return domain models, not entities).

On web we don't have a database entity layer (no Room). API responses and Redux state use the same types (**User**, **AuthUser**, etc.) from **types/**; see **types/user.ts**. We already have **mapWhatsAppUserToUser(w, id)** for **WhatsAppUser → User** (e.g. sample API). If you add a local cache (e.g. IndexedDB) with its own entity shape, add mapper functions (e.g. **entityToUser**, **userToEntity**) in **types/** or a **data/mappers.ts** module.

## Android `repository/CallHistoryRepository.kt` (interface)

- **interface CallHistoryRepository** — repository interface; implementation is **CallHistoryRepositoryImpl** (bound in DataModule). ViewModels inject this and call the methods.
- **fun getCallHistoryUsersStream(): Flow&lt;Result&lt;List&lt;WhatsAppUser&gt;&gt;&gt;** — returns a **Flow** of **Result&lt;List&lt;WhatsAppUser&gt;&gt;**; the screen collects the stream (e.g. from DB + network, with **WhileSubscribedOrRetained**).
- **suspend fun updateCallCallHistoryUsers(whatsappUsers: Result&lt;List&lt;WhatsAppUser&gt;&gt;)** — updates call history (e.g. writes to DB or triggers refresh).

On web the equivalent is **callsSlice** (state: **uiState: UiState&lt;CallHistoryUser[]&gt;**; actions: **setCallHistory**, **setLoading**, **setError**) plus the fetch in **CallsList** (**api.get('/calls')** then **dispatch(setCallHistory(...))**). No Flow—use **useEffect** + one-time or refetch-on-focus; no repository interface—use **useAppSelector(selectCallHistory)** and **useAppDispatch()** + api calls.

## Android `repository/CallHistoryRepositoryImpl.kt` (implementation)

- **@Inject constructor** — Hilt injects **@Dispatcher(WhatsAppDispatchers.IO) ioDispatcher**, **WhatsAppUserService**, **WhatsAppUserDao**.
- **getCallHistoryUsersStream()** — returns a **flow** that: (1) reads **whatsAppUserDao.getWhatsAppUser()** (offline); (2) if empty → **whatsAppUserService.fetchWhatsAppUsers()**, then **updateCallCallHistoryUsers(result)** (write to DB), then **emit(result)**; (3) if not empty → **emit(Result.success(offlineCallHistory.map { it.toModel() }))** (entity → model via **Mappers.toModel**). **.flowOn(ioDispatcher)** runs on IO.
- **updateCallCallHistoryUsers(whatsappUsers)** — maps **WhatsAppUser** to entity via **asEntity()**, then **whatsAppUserDao.insertWhatsAppUsers(entities)**. Cache-first / offline-first: DB first, then network if empty, then persist.

On web **CallsList** fetches **api.get('/calls')** once (e.g. in **useEffect**) and **dispatch(setCallHistory(...))**; no local DB, no cache-first. To mirror the pattern you could add **services/callService.ts** that caches in memory or **localStorage** and returns cache first, then refetches in the background and updates Redux.

## Web equivalent

| Android (core/data) | Web (WhatsChat) |
|--------------------|-----------------|
| core:model          | **types/** (User, AuthUser, UiState, etc.) |
| core:network        | **services/api.ts** + **services/userService.ts** etc.; see **network/README.md** |
| core:database       | No Room equivalent; **localStorage** for tokens/session; in-memory state in **Redux** (store/slices). Optional: IndexedDB for offline cache. |
| Repositories        | **Redux slices** (authSlice, callsSlice, statusSlice, chatSlice) + **contexts** (AuthContext) that call **api** or **services** and hold/update state. No separate repository interfaces; slices and contexts are the data entry points. |
| Hilt (inject repos)  | No DI; **store** (Redux) and **contexts** are used directly (useAppSelector, useAppDispatch, useAuth, useSocket). |

## This app

- **State**: **store/** (Redux) — auth, chat, ui, calls, status. Slices dispatch actions and often call **api** or **services** (e.g. CallsList fetches via api.get('/calls'), dispatch setCallHistory).
- **Auth/session**: **contexts/AuthContext** — uses **api** for verify/profile; syncs with **authSlice** and **localStorage** (tokens, user).
- **API access**: **services/api.ts** (Axios), **services/userService.ts**, **chatService.ts**, **messageService.ts** — used by components and sometimes by slices.
- **Types**: **types/** — request/response and domain types (see types/README.md).

So the “data layer” on web is the combination of **store (slices)**, **contexts**, and **services**: no separate repository layer; components and slices call services/api and update Redux or context state.
