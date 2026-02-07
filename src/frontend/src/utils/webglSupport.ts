/**
 * Utility to check if WebGL is supported in the current browser
 */
export function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return !!gl;
  } catch (e) {
    return false;
  }
}

/**
 * Get WebGL support details
 */
export function getWebGLInfo(): { supported: boolean; version?: string; renderer?: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    
    if (!gl) {
      return { supported: false };
    }

    const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo ? (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : 'Unknown';
    const version = (gl as any).getParameter((gl as any).VERSION);

    return {
      supported: true,
      version,
      renderer,
    };
  } catch (e) {
    return { supported: false };
  }
}
