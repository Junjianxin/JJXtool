/// 安装版目录下会有 NSIS 写入的 uninstall.exe；免安装版（单独拷贝的 exe）没有。
#[tauri::command]
fn is_portable() -> bool {
  std::env::current_exe()
    .ok()
    .and_then(|exe| exe.parent().map(|dir| !dir.join("uninstall.exe").exists()))
    .unwrap_or(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_opener::init())
    .invoke_handler(tauri::generate_handler![is_portable])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
