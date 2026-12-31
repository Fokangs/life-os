#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{path::PathBuf, process::{Child, Command, Stdio}, sync::Mutex};
use tauri::{Manager, RunEvent};

struct Api(Mutex<Option<Child>>);

// Node cannot load scripts from Windows verbatim (\\?\) paths.
fn plain(p: PathBuf) -> PathBuf {
    match p.to_str().and_then(|s| s.strip_prefix(r"\\?\")) {
        Some(s) => PathBuf::from(s),
        None => p,
    }
}

fn start_api(app: &tauri::App) -> Result<Child, Box<dyn std::error::Error>> {
    let exe_dir = std::env::current_exe()?.parent().ok_or("no exe dir")?.to_path_buf();
    let node = exe_dir.join(format!("lifeos-node{}", std::env::consts::EXE_SUFFIX));
    let script = plain(app.path().resource_dir()?.join("api.cjs"));
    let data = app.path().app_data_dir()?;
    std::fs::create_dir_all(&data)?;
    let mut cmd = Command::new(node);
    cmd.arg(script)
        .current_dir(&data)
        .env("LIFE_OS_DATA_DIR", &data)
        .env("LIFE_OS_PARENT_PIPE", "1")
        .env("HOST", "127.0.0.1")
        .env("PORT", "4000")
        .stdin(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    Ok(cmd.spawn()?)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let child = start_api(app)?;
            app.manage(Api(Mutex::new(Some(child))));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building LIFE OS")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                if let Some(mut child) = app.state::<Api>().0.lock().ok().and_then(|mut c| c.take()) {
                    let _ = child.kill();
                }
            }
        });
}
