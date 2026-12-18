#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|_app| {
            #[cfg(target_os = "ios")]
            {
                use tauri::Manager;
                let window = _app.get_webview_window("main").ok_or("Missing main window")?;
                window.with_webview(|view| {
                    extern "C" { fn tech_search_install(web: *mut std::ffi::c_void); }
                    // Tauri invokes this callback on the main thread.
                    unsafe { tech_search_install(view.inner()) };
                })?;
            }
            Ok(())
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .run(tauri::generate_context!())
        .expect("error running Tech Identifier");
}
