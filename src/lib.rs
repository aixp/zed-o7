//! Zed extension for Oberon-07: starts `o7-language-server`.
//!
//! The extension finds the server in this order:
//!
//! 1. The user setting `lsp.o7-language-server.binary.path`.
//! 2. The executable `o7-language-server` on the `PATH` of the worktree.
//!
//! The download of a release (step 3 of section 7.3 of the plan) is not
//! part of this version.

use zed_extension_api::{self as zed, serde_json, settings::LspSettings, LanguageServerId, Result};

/// The name of the executable, and the key of the server in the `lsp`
/// settings of Zed and in `extension.toml`.
const SERVER_NAME: &str = "o7-language-server";

struct O7Extension;

impl O7Extension {
    fn settings(worktree: &zed::Worktree) -> LspSettings {
        LspSettings::for_worktree(SERVER_NAME, worktree).unwrap_or_default()
    }
}

impl zed::Extension for O7Extension {
    fn new() -> Self {
        O7Extension
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &zed::Worktree,
    ) -> Result<zed::Command> {
        let binary = Self::settings(worktree).binary;
        let args = binary
            .as_ref()
            .and_then(|b| b.arguments.clone())
            .unwrap_or_default();

        // 1. The path in the user settings.
        if let Some(path) = binary.as_ref().and_then(|b| b.path.clone()) {
            let env = binary
                .and_then(|b| b.env)
                .map(|env| env.into_iter().collect())
                .unwrap_or_default();
            return Ok(zed::Command {
                command: path,
                args,
                env,
            });
        }

        // 2. The executable on the PATH (for example after `cargo install`).
        if let Some(path) = worktree.which(SERVER_NAME) {
            let mut env = worktree.shell_env();
            if let Some(extra) = binary.and_then(|b| b.env) {
                env.retain(|(k, _)| !extra.contains_key(k));
                env.extend(extra);
            }
            return Ok(zed::Command {
                command: path,
                args,
                env,
            });
        }

        Err(format!(
            "{SERVER_NAME} not found. Install it on the PATH \
             (`cargo install --locked --git https://github.com/aixp/o7-language-server`, \
             or an archive from https://github.com/aixp/o7-language-server/releases), \
             or set `lsp.{SERVER_NAME}.binary.path` in the Zed settings."
        ))
    }

    fn language_server_initialization_options(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &zed::Worktree,
    ) -> Result<Option<serde_json::Value>> {
        Ok(Self::settings(worktree).initialization_options)
    }

    fn language_server_workspace_configuration(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &zed::Worktree,
    ) -> Result<Option<serde_json::Value>> {
        // Zed answers `workspace/configuration` with the value of the
        // requested section of this object. The server requests the section
        // `o7-language-server`, and it also accepts this object in
        // `workspace/didChangeConfiguration`.
        Ok(Self::settings(worktree)
            .settings
            .map(|s| serde_json::json!({ SERVER_NAME: s })))
    }
}

zed::register_extension!(O7Extension);
