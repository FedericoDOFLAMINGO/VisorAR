# VisorAR – Entrega 8: cómo dejarlo funcionando

## Qué cubre cada punto de la entrega

- Catálogos y formularios: Mis mediciones (alta, edición, búsqueda, borrar), Mis espacios y sus cajas (alta, edición, borrar, "¿cabe?"), Registro, Login, Recuperar contraseña y Consentimiento.
- Nube 1, Firebase Authentication: registro, login, Google, recuperar contraseña y eliminar cuenta.
- Nube 2, Cloud Firestore: perfil, mediciones y espacios por usuario, con reglas y caché sin conexión.
- Nube 3 (extra), Firebase Analytics: solo si el usuario activa "Estadísticas anónimas".
- API 1, Google ARCore: pantalla nativa de medición (plugin propio en `android/.../ar/`).
- API 2, Pwned Passwords: rechaza contraseñas filtradas al registrarse.
- API 3, Google Sign-In: botón "Continuar con Google".

## 1. Instalar

En la carpeta del proyecto:

```bash
npm install
```

## 2. Crear el proyecto de Firebase (una sola vez)

1. Entra a https://console.firebase.google.com y crea un proyecto llamado `visorar` (puedes activar Google Analytics).
2. **Authentication** > Comenzar > Método de acceso: habilita **Correo electrónico/contraseña** y **Google**.
3. **Firestore Database** > Crear base de datos > modo producción > región `nam5` o la más cercana.
4. En Firestore > **Reglas**, borra lo que hay, pega el contenido de `firestore.rules` y da **Publicar**.
5. Configuración del proyecto (engrane) > **Tus apps** > agrega una app **Web** (`</>`). Copia los valores de `firebaseConfig`.
6. Copia `.env.example` como `.env` y pega cada valor:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
```

Sin `.env` la app arranca en **modo local** (todo en el dispositivo), útil para probar sin internet.

## 3. Probar en el navegador

```bash
npm run dev
```

Abre la dirección que sale, presiona F12 y activa la vista de celular. En el navegador funcionan Firebase, Google (ventana emergente), Pwned Passwords y los catálogos. ARCore solo funciona en el celular; en el navegador aparece "Capturar a mano".

## 4. App de Android (para ARCore y Google nativo)

1. En Firebase > Configuración del proyecto > **Agregar app** > Android, con paquete `com.visorar.app`.
2. Saca la huella SHA-1 de tu llave de depuración y pégala ahí:

   ```bash
   cd android
   gradlew signingReport        (en Windows)
   ./gradlew signingReport      (en Mac/Linux)
   ```
   Copia el `SHA1` de la variante `debug`.
3. Descarga **google-services.json** y ponlo en `android/app/google-services.json`.
   **Es obligatorio**: sin ese archivo la app de Android se cierra al abrir.
4. Compila e instala con el celular conectado (depuración USB activada):

```bash
npm run build
npx cap sync android
npx cap run android
```

   O abre `android` en Android Studio con `npx cap open android` y dale Run.

Para medir con AR el celular debe ser compatible con ARCore (la mayoría de gama media y alta). La primera vez puede pedir instalar "Google Play Services para AR".

## 5. Comprobar antes de grabar

- `npm test` → 22 pruebas pasando.
- Registrar con la contraseña `Password123` → la rechaza por filtrada (Pwned Passwords).
- Registrar con otra contraseña → llega correo de verificación y aparece en Firebase > Authentication.
- Guardar una medición y un espacio → aparecen en Firestore en `users/{uid}/mediciones` y `users/{uid}/espacios`.
- Entrar con Google → pide aceptar el aviso antes de crear el perfil.
- Medir con AR en el celular → "Usar medida" llena el formulario.
- Mi privacidad > activar estadísticas → en Firebase > Analytics > DebugView se ven los eventos (puede tardar).

## Archivos nuevos o cambiados

- `src/domain/`: `medicion.ts`, `espacio.ts` (validaciones y "¿cabe?"), `aviso.ts` (versión 1.1), `Usuario.ts`, `puertos.ts`
- `src/application/`: `AuthService.ts` (interfaz común + modo local), `CatalogoService.ts`
- `src/infrastructure/firebase/`: Auth, Firestore, Analytics
- `src/infrastructure/`: `PwnedPasswordsVerificador.ts`, `ArCoreMedidor.ts`, `LocalStorageCatalogoRepository.ts`, `composicion.ts`
- `src/presentation/pages/`: Mediciones, MedicionForm, Espacios, EspacioForm, EspacioDetalle, CajaForm, Privacidad, Consentimiento, Recuperar (Home y Login actualizados)
- `android/`: plugin ARCore (`ArMedidorPlugin`, `MedirActivity`, `FondoCamaraRenderer`, `MarcasView`), permisos y dependencias
- `firestore.rules`, `firebase.json`, `.env.example`
- Se quitó Cypress (no se usaba y fallaba al instalar).
