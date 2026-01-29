# Database layer

Mapping from the Android **core/database** module to the web app.

## Android `core/database` (build.gradle.kts)

- **Namespace**: `io.getstream.whatsappclone.database`
- **Plugins**: getstream.android.library, hilt, spotless, **ksp** (Kotlin Symbol Processing)
- **defaultConfig.ksp** — **room.schemaLocation** = `$projectDir/schemas`; required for Room auto migrations (schema file per version). See [Room AutoMigration](https://developer.android.com/reference/kotlin/androidx/room/AutoMigration).
- **Dependencies**:
  - `implementation(project(":core:model"))` — domain types (e.g. for entity mappings)
  - `implementation(libs.androidx.room.runtime)` — Room runtime
  - `implementation(libs.androidx.room.ktx)` — Room KTX (Coroutines / Flow support)
  - `ksp(libs.androidx.room.compiler)` — Room compiler (KSP) for generating DAOs, Database, and migration code

The **database** layer provides **Room**: local SQLite persistence, **entities** (e.g. WhatsAppUserEntity), **DAOs** (e.g. WhatsAppUserDao), and optional **migrations** / auto-migrations. Repositories (core/data) inject DAOs and read/write entities; mappers convert entity ↔ model.

## Android `schemas/.../1.json` (Room schema export)

- **formatVersion**: 1 — Room schema export format.
- **database.version**: 1 — Database version (used for migrations).
- **database.identityHash** — Hash of the schema; Room uses it to verify migrations.
- **database.entities** — One entity: **tableName** `"users"`:
  - **createSql**: `CREATE TABLE IF NOT EXISTS users (name, gender, location, email, login, dateOfBirth, registrationDate, phone, cell, picture, nationality, PRIMARY KEY(name))`. Columns match **WhatsAppUser** (TEXT except **dateOfBirth** / **registrationDate** INTEGER).
  - **fields**: name, gender, location, email, login, dateOfBirth, registrationDate, phone, cell, picture, nationality (all notNull).
  - **primaryKey**: columnNames `["name"]`, autoGenerate false.
- **setupQueries** — Room master table (identity_hash).

On web there is no schema file. If you add **IndexedDB** for offline cache, define an object store (e.g. **"users"**) with **keyPath** `"name"` and store objects with the same fields as **WhatsAppUser** (or **User** with `id` as key). Use **onupgradeneeded** and a version bump when the store shape changes (equivalent to Room migrations).

## Android `WhatsAppCloneDataBase.kt` (Room database)

- **@Database(entities = [WhatsAppUserEntity::class], version = 1, exportSchema = true)** — Room database with one entity (**WhatsAppUserEntity**), **version** 1 (matches schema 1.json), **exportSchema** true (schema JSON exported to `schemas/` for auto-migrations).
- **internal abstract class WhatsAppCloneDataBase : RoomDatabase()** — abstract Room database; Room (KSP) generates the concrete implementation.
- **abstract fun whatsAppUserDao(): WhatsAppUserDao** — provides the DAO for **WhatsAppUserEntity**; repositories (e.g. CallHistoryRepositoryImpl) inject this DAO via Hilt.

On web there is no database class. If you add **IndexedDB**, open a database (e.g. **openDB('WhatsAppClone', 1)**) and in **onupgradeneeded** create an object store **"users"**; expose a small API (e.g. **getUsers()**, **insertUsers(items)**) that wraps **IDBObjectStore** / **IDBTransaction** — that API is the equivalent of **WhatsAppUserDao**. No Hilt; call the wrapper from services or components.

## Android `dao/WhatsAppUserDao.kt` (Room DAO)

- **@Dao** — Room DAO interface; Room (KSP) generates the implementation. **WhatsAppCloneDataBase** exposes **whatsAppUserDao()**; repositories (e.g. CallHistoryRepositoryImpl) inject this DAO.
- **@Query(value = "SELECT * FROM users")** — **suspend fun getWhatsAppUser(): List&lt;WhatsAppUserEntity&gt;** — reads all rows from the **users** table (table name from schema 1.json).
- **@Insert(onConflict = OnConflictStrategy.REPLACE)** — **suspend fun insertWhatsAppUsers(whatsAppUsers: List&lt;WhatsAppUserEntity&gt;)** — inserts (or replaces on primary-key conflict) a list of entities.

On web there is no DAO. If you add **IndexedDB**, the equivalent is a wrapper that: (1) **getUsers()** — open a read-only transaction on the **"users"** store and **getAll()** (or iterate with a cursor); (2) **insertUsers(items)** — open a read-write transaction and **put(item)** for each (or use **put** with the list). Return/accept **User** or **WhatsAppUser**-shaped objects; no Entity type unless you define one for the cache.

## Android `di/DatabaseModule.kt` (Hilt)

- **@Module** + **@InstallIn(SingletonComponent::class)** — provides database bindings at app scope.
- **@Provides** + **@Singleton** — **provideWhatsAppCloneDatabase(@ApplicationContext context: Context): WhatsAppCloneDataBase** — builds the Room database with **Room.databaseBuilder(context, WhatsAppCloneDataBase::class.java, "whatsappclone-database")**.build(). Database file name: **"whatsappclone-database"**.
- **@Provides** + **@Singleton** — **provideWhatsAppUserDao(whatsAppCloneDataBase): WhatsAppUserDao** — returns **whatsAppCloneDataBase.whatsAppUserDao()**. Repositories that need the DAO inject **WhatsAppUserDao**; Hilt provides this singleton.

On web there is no DI module. If you add **IndexedDB**, open the database once (e.g. **idb.openDB('whatsappclone-database', 1, onupgradeneeded)** in a module or at app init) and expose **getUsers()** / **insertUsers()** from that module or a small **database/cache.ts**; components or services import and call it directly. No Hilt.

## Android `entity/WhatsAppUserEntity.kt` (Room entity + Model → Entity mapper)

- **@Entity(tableName = "users")** — Room entity for table **"users"** (matches schema 1.json and **WhatsAppUserDao** queries).
- **data class WhatsAppUserEntity** — **@PrimaryKey val name: String**; then **gender**, **location**, **email**, **login**, **dateOfBirth** (Long), **registrationDate** (Long), **phone**, **cell**, **picture**, **nationality**. Same fields as **WhatsAppUser** (core/model); entity is the DB row shape.
- **fun WhatsAppUser.asEntity(): WhatsAppUserEntity** — extension that maps **WhatsAppUser** (domain model) to **WhatsAppUserEntity** (database entity). Used when writing to the DB (e.g. in **CallHistoryRepositoryImpl.updateCallCallHistoryUsers**). The reverse mapping **Entity.toModel()** lives in **core/data/model/Mappers.kt**.

On web there is no entity type. If you add **IndexedDB**, store **User** or **WhatsAppUser**-shaped objects (from **types/user.ts**) directly in the object store; no separate Entity class unless you want a cache-specific shape and mappers (**toUser()** / **fromUser()**) for it.

## Web equivalent

| Android (core/database) | Web (WhatsChat) |
|-------------------------|-----------------|
| Room (SQLite)           | No SQLite in the browser. **localStorage** for small key-value data (tokens, user JSON); **Redux** for in-memory app state. Optional: **IndexedDB** (or libraries like **idb** / **Dexie.js**) for larger offline cache (e.g. call history, messages). |
| Entities / DAOs         | No entities or DAOs. **localStorage**: `localStorage.getItem/setItem/removeItem` (e.g. in AuthContext for token, user). **IndexedDB** (if used): define object stores and wrap in a small API or use a library. |
| Room schema / migrations | **localStorage** has no schema. For **IndexedDB**, use versioned databases and `onupgradeneeded` for migrations. |
| core:model dependency   | **types/** (User, etc.); used when reading/writing cache (e.g. `JSON.parse(localStorage.getItem('user'))`). |

## This app

- **Session / auth**: **contexts/AuthContext** and **store/slices/authSlice** use **localStorage** for `token`, `refreshToken`, `user` (JSON). No Room; no separate database module.
- **App state**: **store/** (Redux) — in-memory; not persisted except what is synced to localStorage (auth).
- **Optional**: To mirror Room-style offline cache (e.g. for call history or messages), add an **IndexedDB** wrapper (or use **idb**) and a small **database/** or **services/cache.ts** module that reads/writes with the same types as **types/**.
