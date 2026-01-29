# Navigation layer

Mapping from the Android **core/navigation** module to the web app.

## Android `core/navigation` (build.gradle.kts)

- **Namespace**: `io.getstream.whatsappclone.navigation`
- **Plugins**: getstream.android.library, library.compose, hilt, spotless
- **Dependencies**:
  - `implementation(project(":core:model"))` — depends on core/model (user, etc.)
  - `implementation(libs.kotlinx.coroutines.android)` — coroutines
  - `api(libs.androidx.navigation.compose)` — Jetpack Navigation Compose (declarative routes, NavHost, NavController)

## Android `NavigationModule.kt` (Hilt)

- **@Module** + **@InstallIn(SingletonComponent::class)** — provides navigation bindings at app scope.
- **@Binds** + **@Singleton** — binds `WhatsAppCloneComposeNavigator` as the implementation of `AppComposeNavigator` (interface). ViewModels/screens depend on `AppComposeNavigator`; Hilt injects the Compose implementation.

On web there is no DI module: navigation is done via **React Router** and **`ROUTES`** / **`useNavigate()`** or **`useNavigator()`** (see below).

## Android `WhatsAppCloneComposeNavigator.kt` (concrete implementation)

- **@Inject constructor()** — Hilt provides this singleton; it is the concrete implementation of `AppComposeNavigator` bound in `NavigationModule`.
- Does **not** touch `NavController` directly; it only **emits** commands into `navigationCommands` (inherited from `Navigator`):
  - **navigate(route, optionsBuilder?)** → `tryEmit(ComposeNavigationCommand.NavigateToRoute(route, options))`
  - **navigateAndClearBackStack(route)** → `tryEmit(NavigateToRoute(route, navOptions { popUpTo(0) }))` (clear entire stack, then go to route)
  - **popUpTo(route, inclusive)** → `tryEmit(ComposeNavigationCommand.PopUpToRoute(route, inclusive))`
  - **navigateBackWithResult(key, result, route?)** → `tryEmit(ComposeNavigationCommand.NavigateUpWithResult(key, result, route))`
- The **UI** (e.g. NavHost) calls `handleNavigationCommands(navController)` on the same instance; that suspend function **collects** these commands and applies them via `NavController`. So ViewModels inject `AppComposeNavigator`, call `navigate(...)` etc., and the Compose layer turns those into actual NavController calls.

On web **`NavigatorProvider`** is the equivalent: it does not use a command flow; it wraps `useNavigate()` and calls React Router directly from `navigate` / `navigateUp` / `navigateAndClearBackStack`.

## Android `WhatsAppScreens.kt` (sealed screens + route builders)

- **sealed class WhatsAppScreens**(route, index?, navArguments):
  - **name** — full route string from `route` + `appendArguments(navArguments)` (mandatory path args as `/ {arg}`, optional as `?arg={arg}`).
- **Screens**:
  - **Home** — route `"home"` (no args).
  - **Messages** — route `"messages"`, navArgument `channelId` (String); **createRoute(channelId)** builds e.g. `messages/{channelId}`.
  - **CallInfo** — route `"call_info"`, navArgument `user` (WhatsAppUserType); **KEY_USER**; **createRoute(whatsAppUser)** encodes user and builds route.
- **appendArguments** (private) — builds path/query from mandatory (path) and optional (query) args.

On web **`routes.ts`** mirrors this: **ROUTES** (VERIFY, HOME, PROFILE) and path builders **profilePath(userId?)**, **messagesPath(channelId)**, **callInfoPath(userId)**. Messages and CallInfo are currently **in-page** on the main Chat screen (no separate routes); the path builders exist for future deep linking or URL-based conversation/call views.

## Android `navtypes/WhatsAppUserType.kt` (custom NavType)

- **extends NavType&lt;WhatsAppUser&gt;** (isNullableAllowed = false) — custom Navigation argument type for passing `WhatsAppUser` in routes (e.g. CallInfo).
- **get(bundle, key)** / **put(bundle, key, value)** — read/write from Android Bundle as Parcelable.
- **parseValue(value: String)** — parses the route argument string into `WhatsAppUser` using **Json.decodeFromString** (kotlinx.serialization).
- **encodeToString(whatsAppUser)** (companion) — **Uri.encode(Json.encodeToString(whatsAppUser))** for use in the route string (CallInfo.createRoute encodes the user into the URL).

On web we pass **userId** in the path (e.g. `/call_info/:userId`) and load the user on the screen, so we don't need to serialize the full user in the URL. For cases where you do want to pass a user in the URL (e.g. query param), **`navTypes.ts`** provides **encodeUserForRoute(user)** and **decodeUserFromRoute(encoded)** using JSON + encodeURIComponent/decodeURIComponent (web equivalent of Android's encode/decode).

## Android `app/.../navigation/TopLevelDestination.kt` (top-level tabs)

- **data class TopLevelDestination** — **route** (String), **selectedIcon** (Icon?), **unselectedIcon** (Icon?), **iconTextId** (Int? for string resource). Used to describe one tab in the bottom/top nav (route + icons + label).
- **TOP_LEVEL_DESTINATIONS** — List of four destinations: **Camera** (WhatsAppPage.Camera.route, Camera icon); **Chats** (WhatsAppPage.Chats.route, tab_chat label); **Status** (WhatsAppPage.Status.route, tab_status); **Calls** (WhatsAppPage.Calls.route, tab_call). The UI (e.g. bottom bar) iterates this list and shows tabs with icons/labels.
- **sealed class WhatsAppPage**(route, index) — **Camera** ("camera", 0), **Chats** ("chats", 1), **Status** ("status", 2), **Calls** ("calls", 3). Provides route strings and tab indices for the main four screens.

So on Android the **home** screen has four top-level tabs (Camera, Chats, Status, Calls) driven by **TOP_LEVEL_DESTINATIONS** and **WhatsAppPage**. On web the main app screen is **Chat** (`/`) which uses **activeTab** state (`'chats' | 'friends' | 'groups' | 'calls' | 'status'`) and tab buttons to show **ChatList** (chats/friends/groups), **CallsList**, or **StatusList**. There is no separate **Camera** route—the camera is opened from **ChatWindow** as a modal. So the web equivalent of **TopLevelDestination** / **WhatsAppPage** is the **tab keys and content mapping** in **Chat.tsx** (activeTab, tab buttons, conditional render of CallsList/StatusList/ChatList). To mirror Android more closely you could add a **TOP_LEVEL_TABS** config in **routes.ts** or a small **topLevelTabs.ts** (path/key, label, icon component) and use it in Chat.tsx.

| Android (TopLevelDestination.kt) | Web (WhatsChat) |
|----------------------------------|-----------------|
| TopLevelDestination(route, icons, iconTextId) | Tab config: **key** (e.g. `'chats'`, `'calls'`, `'status'`), **label**, optional **icon** (e.g. from designsystem/icons). |
| TOP_LEVEL_DESTINATIONS list | **Chat.tsx** tab state **activeTab** and tab buttons; content switched by conditional render (CallsList, StatusList, ChatList). |
| WhatsAppPage (Camera, Chats, Status, Calls) | Tab keys: **chats**, **friends**, **groups**, **calls**, **status** (see Chat.tsx); no separate route per tab—all under `/`. |
| Camera as top-level tab | Camera is **inside** ChatWindow (modal/overlay when user taps camera); no top-level Camera tab on web. |

## Android `app/.../navigation/WhatsAppPagerContent.kt` (tab pager content)

- **@Composable fun WhatsAppPagerContent(page: Int, composeNavigator: AppComposeNavigator)** — Renders the content for the current **tab pager** page. Used by **WhatsAppTabPager** so that when the user swipes or taps a tab, the correct screen is shown.
- **BackHandler** — When the system back button is pressed, **activity?.finish()** so the app exits (no in-app back stack on Home).
- **when (page)** — Switches on **WhatsAppPage** index:
  - **WhatsAppPage.Camera.index** (0) → **WhatsAppCamera()**
  - **WhatsAppPage.Chats.index** (1) → **WhatsAppChannels(composeNavigator)**
  - **WhatsAppPage.Status.index** (2) → **WhatsAppStatus()**
  - **WhatsAppPage.Calls.index** (3) → **WhatsAppCalls(composeNavigator, hiltViewModel())**

So **WhatsAppPagerContent** is the content switcher for the four tabs (Camera, Chats, Status, Calls); it receives the current **page** index and the **composeNavigator**, and shows the corresponding composable. On web the equivalent is **Chat.tsx** switching on **activeTab** (`'chats' | 'friends' | 'groups' | 'calls' | 'status'`) and rendering **ChatList** (chats/friends/groups), **CallsList**, or **StatusList**. Camera is not a tab on web—it’s opened from **ChatWindow** as a modal. **BackHandler** (finish Activity) has no direct parallel; browser back is handled by React Router (history). To mirror the pager index, use **activeTab** state and tab buttons that set it.

| Android (WhatsAppPagerContent.kt) | Web (WhatsChat) |
|----------------------------------|-----------------|
| when (page) → Camera, Chats, Status, Calls | **Chat.tsx** **activeTab** state; conditional render: **activeTab === 'chats'** → ChatList, **'calls'** → CallsList, **'status'** → StatusList (and friends/groups for ChatList). |
| WhatsAppPagerContent(page, composeNavigator) | Same **Chat** component; **activeTab** is the “page”; **useNavigator()** or **useNavigate()** passed implicitly via context/router. |
| BackHandler { activity?.finish() } | No equivalent; browser back is handled by **Router** (history). On `/` (HOME), back may go to previous site or history entry. |
| hiltViewModel() in Calls | **CallsList** uses Redux (**callsSlice**) and hooks; no ViewModel injection. |

## Android `app/.../ui/WhatsAppTabPager.kt` (tab row + horizontal pager)

- **@Composable fun WhatsAppTabPager(modifier, composeNavigator)** — Composable that builds the **Home** screen body: a **TabRow** (tabs for Camera, Chats, Status, Calls) and a **HorizontalPager** that shows **WhatsAppPagerContent** for the current page. Used inside **WhatsAppNavigation** as the body of the Home composable (Scaffold + TopBar + this).
- **rememberCoroutineScope()** — For launching coroutines (e.g. animate scroll when tab is tapped).
- **rememberPagerState()** — Accompanist **PagerState** (current page index).
- **LaunchedEffect(Unit)** — If **pagerState.currentPage** is **WhatsAppPage.Camera.index** (0), scroll to **WhatsAppPage.Chats.index** (1) so the user doesn’t land on Camera by default.
- **WhatsAppCloneBackground** — Wraps in design-system background.
- **Column** — Vertical layout: **TabRow** on top, **HorizontalPager** below.
- **TabRow** — **selectedTabIndex** = pagerState.currentPage; **indicator** with **pagerTabIndicatorOffset(pagerState, tabPositions)** and **getTabPrimaryColor()**; **divider = {}**; **backgroundColor** = primary; for each **TOP_LEVEL_DESTINATIONS**: **Tab** with **onClick** → **coroutineScope.launch { pagerState.animateScrollToPage(index) }**; content: if destination is not Camera show **Text(route.uppercase())**, else **Icon(WhatsAppIcons.Camera)**; colors via **getSelectedPrimaryColor(selected)** (tab primary when selected, WHITE200 when not).
- **HorizontalPager** — **count** = TOP_LEVEL_DESTINATIONS.size, **state** = pagerState; for each **page** shows **WhatsAppPagerContent(page, composeNavigator)**.
- **getSelectedPrimaryColor(selected)** — Returns tab primary color when selected, WHITE200 when unselected.

So **WhatsAppTabPager** is the tab bar + swipeable pager for the four tabs (Camera, Chats, Status, Calls). On web the equivalent is **Chat.tsx**: the **tab buttons** (chats, friends, groups, calls, status) that set **activeTab** state, and the **content area** that conditionally renders **ChatList**, **CallsList**, or **StatusList**. There is no **HorizontalPager** (swipe)—only tab clicks that update **activeTab**; no LaunchedEffect to avoid Camera—web can default **activeTab** to `'chats'`. **TabRow** + **indicator** map to CSS-styled tab buttons (e.g. `.tab-button.active`).

| Android (WhatsAppTabPager.kt) | Web (WhatsChat) |
|-------------------------------|-----------------|
| TabRow + TOP_LEVEL_DESTINATIONS.forEachIndexed | **Chat.tsx** tab buttons: **chats**, **friends**, **groups**, **calls**, **status**; each sets **activeTab** on click. |
| selectedTabIndex = pagerState.currentPage | **activeTab** state (e.g. `'chats'`); **className** includes `active` when **activeTab === tabKey**. |
| Tab onClick → animateScrollToPage(index) | **onClick** → **setActiveTab(tabKey)**. |
| HorizontalPager + WhatsAppPagerContent(page) | Conditional render: **activeTab === 'chats'** → ChatList, **'calls'** → CallsList, **'status'** → StatusList (no swipe). |
| LaunchedEffect: if Camera scroll to Chats | Default **activeTab** to `'chats'` in **useState**; no effect needed. |
| TabRowDefaults.Indicator, getTabPrimaryColor() | Tab styling in **Chat.css** (e.g. border-bottom, background for active tab). |

## Android `app/.../ui/WhatsAppTopBar.kt` (Home top app bar)

- **@Composable fun WhatsAppTopBar()** — Top app bar for the **Home** screen. Used in **WhatsAppNavigation** as **Scaffold(topBar = { WhatsAppTopBar() })** so it sits above **WhatsAppTabPager**.
- **SmallTopAppBar** — **modifier** fillMaxWidth; **title** = **Text**(app_name from **stringResource(R.string.app_name)**, color tertiary, style titleLarge); **actions** = **Icon**(WhatsAppIcons.Search, 26.dp, tertiary) + **Spacer**(16.dp) + **Icon**(WhatsAppIcons.MoreVert, 26.dp, tertiary); **colors** = TopAppBarDefaults.smallTopAppBarColors(containerColor = primary).
- **@Preview** — Light and dark theme previews for the top bar.

So **WhatsAppTopBar** is the fixed top bar on Home: **app name** (title) + **Search** icon + **More** (three dots) icon, with primary background and tertiary text/icons. On web the equivalent is the **header area** of the main Chat screen: **Chat.tsx** has a **chat-header** with **user info** (avatar, displayName, about) and **header-actions** (ThemeToggle, settings button). The Android bar shows the **app name**; the web bar shows the **current user** and theme/settings. To mirror Android more closely you could add an app-name title and Search/More icons to the Chat header, or keep the user-centric header and document the mapping.

| Android (WhatsAppTopBar.kt) | Web (WhatsChat) |
|----------------------------|-----------------|
| SmallTopAppBar, title = app_name | **Chat.tsx** **.chat-header**: user avatar, displayName, about (or an app title if desired). |
| actions: Search, MoreVert icons | **.header-actions**: **ThemeToggle**, settings button (navigate to profile); optional Search icon. |
| TopAppBarDefaults.smallTopAppBarColors(primary) | **Chat.css** / theme: header background and text color (e.g. primary surface, tertiary text). |
| @Preview light/dark | Manual or Storybook; theme toggled via **ThemeToggle** in the header. |

## Android `app/.../navigation/WhatsAppNavigation.kt` (NavHost graph)

- **fun NavGraphBuilder.whatsAppHomeNavigation(composeNavigator: AppComposeNavigator)** — Extension that registers the app’s composable destinations with Jetpack Navigation:
  - **composable(WhatsAppScreens.Home.name)** — **Home** screen: **Scaffold** with **WhatsAppTopBar()** and body **WhatsAppTabPager**(modifier, composeNavigator). So Home = top bar + tab pager (Camera, Chats, Status, Calls).
  - **composable(WhatsAppScreens.Messages.name, arguments = Messages.navArguments)** — **Messages** screen: reads **channelId** from route arguments, shows **WhatsAppMessages**(channelId, composeNavigator, hiltViewModel()).
  - **composable(WhatsAppScreens.CallInfo.name, arguments = CallInfo.navArguments)** — **CallInfo** screen: reads **WhatsAppUser** from parcelable argument (KEY_USER), shows **WhatsAppCallHistoryInfo**(whatsAppUser, composeNavigator).

So **WhatsAppNavigation** is the NavGraphBuilder that wires **Home** (Scaffold + TopBar + TabPager), **Messages** (channel screen), and **CallInfo** (call history detail) to their composables and the shared **AppComposeNavigator**. On web the equivalent is **App.tsx**: **Routes** with **Route** for **VERIFY**, **HOME** (Chat), **PROFILE**; the **HOME** route renders **Chat** (which has tabs and can show ChatList, CallsList, StatusList, or ChatWindow for a channel). **Messages** and **CallInfo** on Android are separate routes; on web they are **in-page** (ChatWindow for a selected channel, CallHistoryDetails for call info) or could be added as **/messages/:channelId** and **/call_info/:userId** using **messagesPath** / **callInfoPath** from **routes.ts**.

| Android (WhatsAppNavigation.kt) | Web (WhatsChat) |
|----------------------------------|-----------------|
| composable(Home) → Scaffold + TopBar + TabPager | **Route path={ROUTES.HOME}** → **Chat** (tabs + top area); Chat.tsx contains tab bar and conditional content (ChatList, CallsList, StatusList, ChatWindow). |
| composable(Messages, channelId) → WhatsAppMessages | **Chat.tsx** shows **ChatWindow** when a channel is selected (state/context); optional **Route path={messagesPath(':channelId')}** for deep link. |
| composable(CallInfo, user) → WhatsAppCallHistoryInfo | **Chat.tsx** or CallsList shows **CallHistoryDetails** (in-page/modal); optional **Route path={callInfoPath(':userId')}** for deep link. |
| NavGraphBuilder + composable() | **App.tsx** **Routes** + **Route**; each **Route** has **path** and **element** (component). |
| hiltViewModel() in Messages | **ChatWindow** uses Redux/context and props; no ViewModel—hooks and store. |

## Android `app/.../ui/WhatsAppCloneMain.kt` (root composable)

- **@Composable fun WhatsAppCloneMain(composeNavigator: AppComposeNavigator)** — Root composable for the app UI; called from **MainActivity** via **setContent { WhatsAppCloneMain(appComposeNavigator) }**.
- **WhatsAppCloneComposeTheme** — Wraps the whole tree in the app theme (colors, typography, Material theme).
- **rememberNavController()** — Creates the **NavController** that drives the NavHost (back stack, current screen).
- **LaunchedEffect(Unit)** — Starts a coroutine that runs **composeNavigator.handleNavigationCommands(navHostController)** so that when ViewModels (or UI) emit navigation commands into **navigationCommands**, they are collected and applied to the **NavController** (navigate, pop, etc.).
- **WhatsAppCloneBackground** — Wraps content in the design-system background (e.g. surface color).
- **WhatsAppNavHost** — The **NavHost** (navHostController, composeNavigator) that registers routes (Home, Messages, CallInfo) and shows the current screen.

So **WhatsAppCloneMain** is the root UI: theme → NavController → launch command handler → background → NavHost. On web the equivalent is **App.tsx**: **WhatsAppThemeProvider** (theme), **Router** (history / “NavController”), **NavigatorProvider** (wraps **useNavigate()** so **useNavigator()** is available), **Routes** (like NavHost). There is no **LaunchedEffect** / **handleNavigationCommands** because the web navigator calls **navigate()** / **navigateUp()** directly on the router; no command flow. **WhatsAppCloneBackground** maps to the theme/background in **WhatsAppTheme.css** or layout wrappers.

| Android (WhatsAppCloneMain.kt) | Web (WhatsChat) |
|--------------------------------|-----------------|
| WhatsAppCloneComposeTheme | **WhatsAppThemeProvider** in **App.tsx** (theme/WhatsAppTheme.tsx + WhatsAppTheme.css). |
| rememberNavController() | **Router** (BrowserRouter) provides history; **Routes** + **Route** define screens. |
| LaunchedEffect + handleNavigationCommands(navController) | No command flow; **NavigatorProvider** wraps **useNavigate()**; components call **navigate()** / **navigateUp()** directly. |
| WhatsAppCloneBackground | Theme/layout in **WhatsAppTheme.css** or root layout; **Background** component from designsystem where needed. |
| WhatsAppNavHost(navHostController, composeNavigator) | **Routes** in **App.tsx** (path + element per route); **NavigatorProvider** wraps **Routes** so children get **useNavigator()**. |

## Android `Navigator.kt` (AppComposeNavigator)

- **Navigator** (abstract base):
  - `navigationCommands: MutableSharedFlow<NavigationCommand>` — buffer for nav commands (ViewModels emit; UI collects).
  - `navControllerFlow: MutableStateFlow<NavController?>` — so ViewModels can observe NavController before composition.
  - `navigateUp()` — emits `NavigationCommand.NavigateUp`.

- **AppComposeNavigator** (abstract, extends Navigator):
  - `navigate(route: String, optionsBuilder: (NavOptionsBuilder.() -> Unit)? = null)` — go to route with optional options.
  - `navigateBackWithResult<T>(key, result, route?)` — pop and pass result back to previous screen (SavedStateHandle).
  - `popUpTo(route, inclusive)` — pop back stack to route.
  - `navigateAndClearBackStack(route)` — clear back stack and go to route.
  - `handleNavigationCommands(navController)` — suspend; collects `navigationCommands` and applies them (NavigateToRoute, NavigateUp, PopUpToRoute, NavigateUpWithResult).
  - `canNavUp(navController)` — whether back is available.

On web the equivalent is **`NavigatorContext`** + **`useNavigator()`**: `navigate(route, options?)`, `navigateUp()`, `navigateAndClearBackStack(route)`. No command flow; components call the navigator directly. Use **`NavigatorProvider`** inside **Router** (see `App.tsx`). Optional: use **`useNavigator()`** instead of **`useNavigate()`** when you want the abstract API.

## Web equivalent

| Android (core/navigation)     | Web (WhatsChat)                                      |
|------------------------------|------------------------------------------------------|
| Navigation Compose           | **React Router** (`react-router-dom`: `BrowserRouter`, `Routes`, `Route`, `Navigate`) |
| NavHost / NavController      | `Router` + `Routes` in `App.tsx`; `useNavigate()` in components |
| Hilt (DI for ViewModels)     | React context (`AuthProvider`, `SocketProvider`) + Redux; no separate DI |
| Coroutines                   | Promises / async-await; no explicit coroutine layer |
| core:model dependency        | `types/` (User, AuthUser, etc.); used by routes and guards |

## Routes (this app)

Defined in `App.tsx`; path constants in `routes.ts`.

| Path       | Screen              | Auth     | Notes                          |
|------------|---------------------|----------|---------------------------------|
| `/verify`  | PhoneVerification   | Public  | OTP login                       |
| `/`        | Chat (Chat.tsx)      | Private | Main app; tabs: Chats, Status, Calls |
| `/profile` | Profile             | Private | Profile + settings              |
| `*`        | —                   | —       | Redirect to `/`                 |

- **PrivateRoute**: Wraps `/` and `/profile`; redirects to `/verify` when unauthenticated. Loading state shows `WhatsAppLoadingIndicator`.
- **useNavigate()** is used in: `MessageTopBar`, `Chat`, `Profile` (back, profile deep link, etc.).

## Usage

- Import path constants from `./navigation/routes` when building links or redirects.
- Use **`useNavigator()`** from `./navigation/NavigatorContext` for an AppComposeNavigator-like API (`navigate`, `navigateUp`, `navigateAndClearBackStack`), or **`useNavigate()`** from React Router directly.
- Keep route definitions in `App.tsx`; add new routes there and document them in this README and in `routes.ts`.
