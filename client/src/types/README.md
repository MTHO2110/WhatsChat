# Model / types layer

Mapping from the Android **core/model** module to the web app.

## Android `core/model` (build.gradle.kts)

- **Namespace**: `io.getstream.whatsappclone.model`
- **Provides**:
  - `api(libs.stream.client)` — Stream Chat client
  - `api(libs.retrofit.kotlin.serialization)` — HTTP client + Kotlin serialization
  - `api(libs.kotlinx.serialization.json)` — JSON (de)serialization
  - `id("kotlin-parcelize")` — Parcelable for Android IPC

## Web equivalent

| Android (core/model)        | Web (WhatsChat)                          |
|----------------------------|------------------------------------------|
| Stream Chat client         | Custom REST + Socket.IO (`services/api.ts`, `SocketContext`) |
| Retrofit + Kotlin serialization | Axios + native JSON (`services/api.ts`, `Content-Type: application/json`) |
| kotlinx.serialization.json | Built-in `JSON.parse` / `JSON.stringify`, Axios response/request |
| Parcelize                  | N/A (no Android IPC); props/context/Redux carry data |
| Domain / DTO types         | `client/src/types/*` (this folder)        |
| Backend persistence models | `server/models/*` (Mongoose: User, Message, Call, Status, etc.) |

## This folder

- **`uistate.ts`** — `UiState<T>` (idle | loading | success | error), type guards, and domain interfaces:
  - `CallHistoryUser`, `CallRecord`, `StatusItem`, `StatusGroup`, `AuthUser`, `ConversationSummary`
- **`user.ts`** — User model (aligned with Android `WhatsAppUser.kt`):
  - `WhatsAppUser`: Android parity (gender, name, location, email, login, dateOfBirth, registrationDate, phone, cell, picture, nationality)
  - `User`: App user shape (id, displayName, phoneNumber?, username?, email?, about?, profilePicture?); use in components instead of local `interface User`
  - `mapWhatsAppUserToUser(w, id)`: map Android-style payload to `User`
- Use these types in Redux slices, API responses, and components so the “model” layer stays consistent with the Android app’s domain and UI state patterns.
