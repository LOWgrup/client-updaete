// The HUD mod kept in compatible profiles when enabled. Exactly one HUD jar is in the mods folder:
// - Fabric and Quilt 1.21.4 and 26.3: the LOW HUD (Viento build, 36 modules, Light and Normal modes).
// - Fabric 1.21, 1.21.1, 1.21.2, 1.21.3 and 1.21.5 to 1.21.11: HudFabric 1.1.0 (MIT, ABC_Nova), with an
//   in-game HUD editor. Its jars are the author's official builds, one per version range
//   (license: resources/hudfabric/LICENSE-HudFabric.txt).
// Any other version or loader gets no HUD, and an existing HUD jar is removed there.
//
// The jars are compiled into the launcher (include_bytes!), so they never depend on a resource
// folder on disk: dev builds, the installer and portable copies all work the same way.

use crate::download;
use crate::error::{AppError, AppResult};
use crate::modrinth;
use reqwest::Client;
use std::path::Path;
use tauri::AppHandle;

/// File name of the LOW HUD in the mods folder.
const VIENTO_FILE: &str = "viento-hud.jar";
/// File name of HudFabric in the mods folder, and its Modrinth project id.
const HUDFABRIC_FILE: &str = "hudfabric.jar";
const HUDFABRIC_PROJECT: &str = "jNODUcnv";
const FABRIC_API: &str = "P7dR8mSH";

/// 1.21.4 uses the Yarn build (client-mod), 26.x the Mojang-names build (client-mod-26).
const JAR_VIENTO_1_21_4: &[u8] = include_bytes!("../resources/viento-hud.jar");
const JAR_VIENTO_26_3: &[u8] = include_bytes!("../resources/viento-hud-26.3.jar");

/// HudFabric 1.1.0 builds, one per Minecraft version range.
const HUDFABRIC_1_21_1: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-1-SNAPSHOT-1.21-1.21.1.jar");
const HUDFABRIC_1_21_2_5: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-2-SNAPSHOT-1.21.2-1.21.5.jar");
const HUDFABRIC_1_21_6_7: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-3-SNAPSHOT-1.21.6-1.21.7.jar");
const HUDFABRIC_1_21_8: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-4-SNAPSHOT-1.21.8.jar");
const HUDFABRIC_1_21_9_10: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-5-SNAPSHOT-1.21.9-1.21.10.jar");
const HUDFABRIC_1_21_11: &[u8] = include_bytes!("../resources/hudfabric/HudFabric-1.1.0-6-SNAPSHOT-1.21.11.jar");

/// One HUD jar for a profile: its file name, its bytes, and the Modrinth project it belongs to.
struct Hud {
    file: &'static str,
    jar: &'static [u8],
    project: Option<&'static str>,
}

fn viento(jar: &'static [u8]) -> Option<Hud> {
    Some(Hud { file: VIENTO_FILE, jar, project: None })
}

fn hudfabric(jar: &'static [u8]) -> Option<Hud> {
    Some(Hud { file: HUDFABRIC_FILE, jar, project: Some(HUDFABRIC_PROJECT) })
}

/// The HUD jar a profile needs, if any.
fn hud_for(mc: &str, loader: &str) -> Option<Hud> {
    let fabric_or_quilt = loader == "fabric" || loader == "quilt";
    let fabric = loader == "fabric";
    match mc {
        "1.21.4" if fabric_or_quilt => viento(JAR_VIENTO_1_21_4),
        "26.3" if fabric_or_quilt => viento(JAR_VIENTO_26_3),
        "1.21" | "1.21.1" if fabric => hudfabric(HUDFABRIC_1_21_1),
        "1.21.2" | "1.21.3" | "1.21.5" if fabric => hudfabric(HUDFABRIC_1_21_2_5),
        "1.21.6" | "1.21.7" if fabric => hudfabric(HUDFABRIC_1_21_6_7),
        "1.21.8" if fabric => hudfabric(HUDFABRIC_1_21_8),
        "1.21.9" | "1.21.10" if fabric => hudfabric(HUDFABRIC_1_21_9_10),
        "1.21.11" if fabric => hudfabric(HUDFABRIC_1_21_11),
        _ => None,
    }
}

pub fn supported(mc: &str, loader: &str) -> bool {
    hud_for(mc, loader).is_some()
}

/// Removes a HUD jar and its disabled copy from the profile's mods folder.
fn remove_hud(target: &Path) -> AppResult<()> {
    for p in [target.to_path_buf(), target.with_extension("jar.disabled")] {
        if p.is_file() {
            std::fs::remove_file(&p).map_err(|e| AppError::Storage(e.to_string()))?;
        }
    }
    Ok(())
}

pub async fn ensure(
    app: &AppHandle,
    http: &Client,
    profile_dir: &Path,
    mc: &str,
    loader: &str,
    enabled: bool,
    mode: &str,
) -> AppResult<()> {
    let mods = profile_dir.join("mods");
    // Tell the mod which performance mode is active (Normal-only modules are locked in Light).
    let cfg = profile_dir.join("config");
    if std::fs::create_dir_all(&cfg).is_ok() {
        let _ = std::fs::write(cfg.join("viento-hud-launcher.json"), format!("{{\"mode\":\"{mode}\"}}\n"));
    }

    // Only the jar this profile needs may be present; any other HUD jar is removed.
    let want = hud_for(mc, loader).filter(|_| enabled);
    for name in [VIENTO_FILE, HUDFABRIC_FILE] {
        if want.as_ref().map(|h| h.file) != Some(name) {
            remove_hud(&mods.join(name))?;
        }
    }
    let Some(hud) = want else { return Ok(()) };
    let target = mods.join(hud.file);
    if target.with_extension("jar.disabled").is_file() {
        return Ok(()); // the player disabled it in the Mods page: respect that
    }

    // The HUD needs Fabric API. It is installed before the HUD jar is written: a HUD jar without
    // Fabric API would stop the game from starting, so on failure the HUD jar is removed again.
    let installed = modrinth::list_installed(http, profile_dir, mc, loader, false)
        .await
        .unwrap_or_default();
    // HudFabric already installed from Modrinth (by hand, or by an update there): never add a second copy.
    if let Some(project) = hud.project {
        if installed.iter().any(|f| f.project_id.as_deref() == Some(project) && f.file_name != hud.file) {
            return remove_hud(&target);
        }
    }
    let has_api = installed.iter().any(|f| f.project_id.as_deref() == Some(FABRIC_API));
    if !has_api {
        if let Err(e) = modrinth::install(app, http, profile_dir, "mod", mc, loader, "fabric-api", None).await {
            let _ = remove_hud(&target);
            return Err(e);
        }
    }

    let current = std::fs::read(&target).ok();
    if current.as_deref().map(download::sha1_hex) != Some(download::sha1_hex(hud.jar)) {
        std::fs::create_dir_all(target.parent().unwrap()).map_err(|e| AppError::Storage(e.to_string()))?;
        std::fs::write(&target, hud.jar).map_err(|e| AppError::Storage(e.to_string()))?;
    }
    Ok(())
}
