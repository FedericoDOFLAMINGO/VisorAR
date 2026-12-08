# VisorAR – Video script (English)

Aprox. 4–5 minutos. Lo que va entre [corchetes] es lo que haces en pantalla.

---

**1. Intro (20 s)**
[Show the login screen on the phone]
Hi, my name is Fernando Ledesma, from group IDGS 10-B. This is VisorAR, a mobile app made with Ionic, React and Capacitor. It measures spaces with the phone camera using augmented reality, and it tells you if a piece of furniture fits in that space.

**2. Cloud service 1: Firebase Authentication + API 2: Pwned Passwords (50 s)**
[Go to "Regístrate", fill the form, use the password Password123]
To create an account I use Firebase Authentication. First, the app checks the password with the Pwned Passwords API. This password appeared millions of times in data breaches, so the app rejects it. Only the first five characters of the password hash are sent, so the real password never leaves the phone.
[Change the password, read the privacy notice, accept it, create the account]
Before creating the account, the user must read and accept the privacy notice. Now the account is created.
[Show Firebase console > Authentication with the new user]
Here in the Firebase console we can see the new user. Firebase also sends a verification email.

**3. API 3: Google Sign-In (30 s)**
[Log out, tap "Continuar con Google", choose an account]
The user can also sign in with Google. The app uses Google Sign-In through Firebase. If it is the first time, the app asks the user to accept the privacy notice before creating the profile.

**4. Catalogs and forms (60 s)**
[Open "Mis mediciones", tap +, show the validation errors, then save a measurement]
This is the measurements catalog. The form validates the data: the name is required and the distance must be between 1 centimeter and 100 meters. I can create, edit, search and delete measurements.
[Open "Mis espacios", create a room, add two boxes: one that fits and one that does not]
This is the spaces catalog. I register a room with its width, length and height. Then I add boxes with the size of my furniture. The app tells me if each box fits, if it fits only when rotated, or how many centimeters are missing.

**5. API 1: Google ARCore (50 s)**
[Tap "Medir con realidad aumentada", move the phone, tap two points on the floor]
This is the main feature. I use Google ARCore with a native Capacitor plugin. ARCore detects the floor, I tap two points, and it calculates the distance between them. The camera video is processed only on the phone; it is never saved or sent.
[Tap "Usar medida" and save it]
The measurement goes back to the form and I save it.

**6. Cloud service 2: Cloud Firestore (40 s)**
[Show Firebase console > Firestore > users > uid > mediciones and espacios]
All the data is saved in Cloud Firestore. Each user has their own branch, and the security rules allow every user to read and write only their own data. Firestore also works offline and syncs when the connection comes back.

**7. Privacy and Analytics (30 s)**
[Open "Mi privacidad", turn on anonymous statistics]
In "My privacy" the user can see the accepted notice version, turn on anonymous statistics, which activates Firebase Analytics, and delete the account with all the data.

**8. Closing (15 s)**
So, VisorAR uses two cloud services, Firebase Authentication and Cloud Firestore, plus Analytics, and three third-party APIs: ARCore, Pwned Passwords and Google Sign-In. Thank you for watching.
