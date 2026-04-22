// Maps Supabase Auth / PostgREST errors to friendly Spanish messages.

const MAP = [
  [/invalid login credentials/i, 'Credenciales incorrectas'],
  [/email address .* is invalid|email address is invalid|invalid email/i,
    'El correo no es válido. Usa un dominio real (evita @gym.com, @test.com, etc.) y revisa que no tenga espacios.'],
  [/user already registered|already been registered|duplicate key value/i,
    'Ya existe un administrador con ese correo.'],
  [/password should be at least/i, 'La contraseña es demasiado corta (mínimo 6 caracteres).'],
  [/weak password|password is too weak/i, 'La contraseña es demasiado débil.'],
  [/signup is disabled|signups not allowed/i,
    'El registro está deshabilitado en Supabase. Actívalo en Authentication → Providers → Email.'],
  [/email rate limit|over.*rate limit/i,
    'Has superado el límite de envíos. Espera unos minutos antes de reintentar.'],
  [/network|fetch|timeout/i, 'Problema de conexión. Verifica tu internet e intenta de nuevo.'],
  [/jwt|not authenticated|not authorized/i, 'Tu sesión ha expirado. Vuelve a iniciar sesión.'],
  [/row-level security|permission denied|policy/i,
    'No tienes permisos para esta acción.'],
]

export function translateAuthError(err) {
  if (!err) return 'Ocurrió un error inesperado.'
  const msg = typeof err === 'string' ? err : err.message || ''
  for (const [pattern, friendly] of MAP) {
    if (pattern.test(msg)) return friendly
  }
  return msg || 'Ocurrió un error inesperado.'
}

// Basic RFC-ish email check — mirrors what Supabase expects on the client.
export function isValidEmail(email) {
  if (!email) return false
  const e = String(email).trim()
  if (e.length < 5 || e.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}
