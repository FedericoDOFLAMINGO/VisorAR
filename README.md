# VisorAR

App móvil para **medir espacios con la cámara y realidad aumentada** y comprobar si un mueble cabe.

Proyecto de la materia **Desarrollo Móvil Integral**, IDGS 10-B, Universidad Tecnológica de Aguascalientes.

## Tecnologías

- Ionic 9 + React 19 + Vite
- Capacitor 8 (Android)
- Arquitectura por capas: `domain`, `application`, `infrastructure`, `presentation`

## Servicios en la nube

1. **Firebase Authentication**: registro, login, Google, recuperar contraseña y eliminar cuenta.
2. **Cloud Firestore**: perfil, mediciones y espacios por usuario, con reglas de seguridad.
3. **Firebase Analytics** (extra): solo si el usuario activa las estadísticas anónimas.

## APIs de terceros

1. **Google ARCore**: medición nativa con la cámara.
2. **Pwned Passwords**: rechaza contraseñas filtradas al registrarse.
3. **Google Sign-In**: botón "Continuar con Google".

## Cómo correrlo

```bash
npm install
cp .env.example .env   # y pega los datos de tu app web de Firebase
npm run dev
```

Sin `.env` la app arranca en modo local, sin nube.

Pruebas: `npm test`

Los pasos completos (Firebase, Android y ARCore) están en [PASOS.md](PASOS.md).

## Autor

Fernando Ledesma, matrícula 221181
