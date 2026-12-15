//! Renderização do mundo 3D sobre `wgpu` (sem engine).
//!
//! atalho: este crate nasce como configuração + fronteira de erro; a criação
//! da surface e o pipeline PBR entram pelo spike GPUI×wgpu do kit
//! (`rust-game-kit/README.md`). Trocar quando o spike provar o caminho
//! textura-offscreen → elemento GPUI.

#![forbid(unsafe_code)]

/// Preferência de backend gráfico, com fallbacks explícitos do kit.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BackendPreference {
    /// Vulkan/D3D12/Metal conforme a plataforma, GL como rede de segurança.
    Auto,
    /// Forçar a família Vulkan/D3D12/Metal (sem GL).
    PrimaryApi,
    /// Forçar OpenGL/OpenGL ES (hardware sem Vulkan; WebGL na web).
    OpenGlFallback,
}

/// Erro de inicialização do renderizador, tipado na fronteira.
#[derive(Debug, thiserror::Error)]
pub enum RenderInitializationError {
    #[error("nenhum adaptador gráfico compatível foi encontrado")]
    NoCompatibleAdapter,
    #[error("o dispositivo gráfico foi perdido: {0}")]
    DeviceLost(String),
}

/// Configuração do renderizador do mundo.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct RenderSettings {
    pub backend_preference: BackendPreference,
    /// Teto de anisotropia de texturas (15–16 em GPU discreta custa fill em ângulo rasante).
    pub maximum_anisotropy: u32,
}

impl Default for RenderSettings {
    fn default() -> Self {
        Self {
            backend_preference: BackendPreference::Auto,
            maximum_anisotropy: 4,
        }
    }
}

/// Máscara de backends do `wgpu` para uma preferência do kit.
pub fn backends_for(preference: BackendPreference) -> wgpu::Backends {
    match preference {
        BackendPreference::Auto => wgpu::Backends::PRIMARY | wgpu::Backends::GL,
        BackendPreference::PrimaryApi => wgpu::Backends::PRIMARY,
        BackendPreference::OpenGlFallback => wgpu::Backends::GL,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn auto_preference_includes_gl_fallback() {
        let backends = backends_for(BackendPreference::Auto);
        assert!(backends.contains(wgpu::Backends::GL));
        assert!(backends.contains(wgpu::Backends::VULKAN));
    }

    #[test]
    fn open_gl_fallback_is_gl_only() {
        assert_eq!(
            backends_for(BackendPreference::OpenGlFallback),
            wgpu::Backends::GL
        );
    }
}
