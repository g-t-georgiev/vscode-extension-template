//! The desktop shell (the `tauri` module): one window showing the web app from src/web. Native
//! features (dialogs, the file system…) are Tauri plugins, added here and allowed one by one in
//! capabilities/default.json.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running the desktop app");
}
