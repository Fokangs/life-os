# LIFE OS Mobile

The mobile target is designed for Expo + React Native and shares domain contracts with the web client. Create the native shell when the API contract stabilizes:

```bash
npx create-expo-app@latest life-os-mobile --template blank-typescript
```

Configure `EXPO_PUBLIC_API_URL` to the reachable LIFE OS API URL. Do not use `localhost` on a physical phone; use the development machine's LAN address. Planned native integrations: push notifications, secure token storage, camera/media picker, deep links and offline cache.
