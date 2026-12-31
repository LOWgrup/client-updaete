//! LOW CLIENT native performance helper.
//! Applies modest tuning only to a verified Java game process; no global settings are changed.
use std::env;

#[cfg(windows)]
mod win {
    use std::ffi::c_void;
    type Handle = *mut c_void;
    const PROCESS_SET_INFORMATION: u32 = 0x0200;
    const PROCESS_QUERY_LIMITED_INFORMATION: u32 = 0x1000;
    const ABOVE_NORMAL_PRIORITY_CLASS: u32 = 0x0000_8000;
    const PROCESS_POWER_THROTTLING: i32 = 4;
    const PROCESS_POWER_THROTTLING_EXECUTION_SPEED: u32 = 0x1;

    #[repr(C)]
    struct PowerThrottlingState {
        version: u32,
        control_mask: u32,
        state_mask: u32,
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn OpenProcess(access: u32, inherit: i32, process_id: u32) -> Handle;
        fn QueryFullProcessImageNameW(process: Handle, flags: u32, exe_name: *mut u16, size: *mut u32) -> i32;
        fn SetPriorityClass(process: Handle, priority_class: u32) -> i32;
        fn SetProcessInformation(process: Handle, info_class: i32, info: *const c_void, size: u32) -> i32;
        fn CloseHandle(handle: Handle) -> i32;
    }

    pub fn tune(pid: u32) -> Result<(), String> {
        if pid == 0 { return Err("Invalid process id".into()); }
        unsafe {
            let handle = OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if handle.is_null() { return Err(format!("OpenProcess failed ({})", std::io::Error::last_os_error())); }

            // Guard against accidentally tuning a non-game process if a bad PID is passed.
            let mut path = [0u16; 32_768];
            let mut length = path.len() as u32;
            let queried = QueryFullProcessImageNameW(handle, 0, path.as_mut_ptr(), &mut length);
            if queried == 0 {
                let error = std::io::Error::last_os_error();
                CloseHandle(handle);
                return Err(format!("Could not verify target process ({error})"));
            }
            let image = String::from_utf16_lossy(&path[..length as usize]);
            let executable = image.rsplit(['\\', '/']).next().unwrap_or("").to_ascii_lowercase();
            if executable != "java.exe" && executable != "javaw.exe" {
                CloseHandle(handle);
                return Err(format!("Refusing to tune non-Java process: {executable}"));
            }

            if SetPriorityClass(handle, ABOVE_NORMAL_PRIORITY_CLASS) == 0 {
                let error = std::io::Error::last_os_error();
                CloseHandle(handle);
                return Err(format!("SetPriorityClass failed ({error})"));
            }
            // Disable Windows EcoQoS execution-speed throttling for this Java process only.
            // Older Windows versions may not support this information class; priority still applies.
            let power = PowerThrottlingState {
                version: 1,
                control_mask: PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
                state_mask: 0,
            };
            let _ = SetProcessInformation(
                handle,
                PROCESS_POWER_THROTTLING,
                &power as *const _ as *const c_void,
                std::mem::size_of::<PowerThrottlingState>() as u32,
            );
            CloseHandle(handle);
            Ok(())
        }
    }
}

fn main() {
    let mut args = env::args().skip(1);
    let command = args.next().unwrap_or_default();
    let pid = args.next().and_then(|v| v.parse::<u32>().ok());
    if command != "tune" || pid.is_none() {
        eprintln!("Usage: low-fps-engine tune <pid>");
        std::process::exit(2);
    }
    #[cfg(windows)]
    if let Err(error) = win::tune(pid.unwrap()) {
        eprintln!("{error}");
        std::process::exit(1);
    }
    #[cfg(not(windows))]
    {
        let _ = pid;
        eprintln!("LOW FPS Engine currently supports Windows only");
        std::process::exit(3);
    }
    #[cfg(windows)]
    println!("LOW FPS Engine: Java process priority set to ABOVE_NORMAL; EcoQoS throttle disabled when supported");
}
