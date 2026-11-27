import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), provideFirebaseApp(() => initializeApp({ 
      apiKey: "AIzaSyB3RiLRidvbeuzToJ7xEyiQa01ytt1Q7A8", 
      authDomain: "kbinder-96a50.firebaseapp.com", 
      projectId: "kbinder-96a50", 
      storageBucket: "kbinder-96a50.firebasestorage.app", 
      messagingSenderId: "345742355070", 
      appId: "1:345742355070:web:43963a81ce7fa41298862f" 
    })), 
    provideFirestore(() => getFirestore())
  ]
};
