// Desktop entry point; the app itself is set up in lib.rs so the
// Android build can start it too.

#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

fn main() {
    omnio_lib::run()
}
