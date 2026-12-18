importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAmOgSYh651soDAhlho-Wv9JKDaCxYfbdc",
  authDomain: "alrabee.firebaseapp.com",
  projectId: "alrabee",
  storageBucket: "alrabee.firebasestorage.app",
  messagingSenderId: "881041910418",
  appId: "1:881041910418:web:2d8b246c61512b9082944b"
});

// الإشعارات في الخلفية بيعرضها Firebase تلقائياً، والضغط عليها بيفتح رابط الموقع
firebase.messaging();
