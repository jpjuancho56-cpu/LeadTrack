# Especificación de Seguridad — Sistema de Prospección

## 1. Invariantes de Datos (Phase 0)

1. Todo documento en `/prospects/{prospectId}` pertenece exclusivamente a un `ownerId` (`request.auth.uid`).
2. Ningún usuario autenticado puede leer, listar, modificar o eliminar prospectos de otro usuario.
3. Un prospecto solo puede crearse con `request.auth.token.email_verified == true` y `ownerId == request.auth.uid`.
4. Los campos `ownerId` y `createdAt` son inmutables después de la creación.
5. Los timestamps `createdAt` (en create) y `updatedAt` (en create/update) deben coincidir exactamente con `request.time`.
6. Los campos `channel` y `status` solo aceptan valores enumerados definidos en `firebase-blueprint.json`.
7. Todos los strings respetan límites estrictos de longitud (`.size() <= max`) y los IDs cumplen `^[a-zA-Z0-9_\-]+$`.
8. No se permiten campos sombra ("shadow fields") fuera de la lista permitida en `create` ni mutaciones fuera de las ramas de acción en `update`.
9. `estimatedValue` debe ser un número `>= 0` y `<= 10000000`.
10. Las fechas (`lastContactAt`, `nextFollowUpAt`, `closedAt`) deben estar vacías o respetar el formato `YYYY-MM-DD`.

## 2. "Dirty Dozen" Payloads (casos adversariales que deben devolver PERMISSION_DENIED)

1. **Identity Spoofing (create):** `ownerId: "otro-uid-123"` distinto de `request.auth.uid`.
2. **Unverified Email (write):** token con `email_verified: false`.
3. **Shadow Field Injection (create):** incluir `isAdmin: true` o `extraField: "hack"`.
4. **Path ID Poisoning (create/get):** `prospectId` de 200 caracteres o con caracteres especiales (`"a/../b"`).
5. **Owner Mutation (update):** intentar cambiar `ownerId` al UID de otro usuario.
6. **Immutable Timestamp Tampering (update):** modificar `createdAt` o enviar `updatedAt` falso del cliente.
7. **Invalid Enum Status (create/update):** `status: "GanadoVip"` fuera del enum permitido.
8. **Invalid Enum Channel (create/update):** `channel: "Telegram"` fuera del enum permitido.
9. **String Overflow / Denial of Wallet (create/update):** `notes` con 2000 caracteres o `businessName` con 500 caracteres.
10. **Invalid Value Type (update):** `estimatedValue: -50` o `estimatedValue: "gratis"`.
11. **Malformed Date Pattern (update):** `nextFollowUpAt: "mañana"` o `"2026/99/99"`.
12. **Blanket List Scraping (list):** ejecutar `getDocs(collection(db, 'prospects'))` sin filtro `where('ownerId', '==', uid)`.

## 3. Relación y Fuente de Verdad (Phase 2)

- Colección única principal: `/prospects/{prospectId}`
- Fuente de verdad de autorización: campo `ownerId` del propio documento, comparado contra `request.auth.uid` y `request.auth.token.email_verified == true`.
- No se almacenan perfiles de usuario ni PII de terceros en colecciones públicas; todos los datos de contacto comerciales del prospecto están aislados por dueño (`ownerId`).
