# LIFE OS Desktop

Desktop target: Tauri 2 wrapping the responsive web client. The native shell should provide secure credential storage, OS notifications, deep links and an optional background companion process. The web client remains the shared UI; privileged operations must stay in a narrow Rust command allow-list.

Bootstrap after the web build is stable:
```bash
npm create tauri-app@latest
```
