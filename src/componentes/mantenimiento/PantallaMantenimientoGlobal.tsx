import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AlertTriangle, LogIn, RefreshCw, ShieldAlert } from 'lucide-react'
import { useMantenimiento } from '../../mantenimiento/useMantenimiento'
import { useSesion } from '../../sesion/contexto'

export function PantallaMantenimientoGlobal() {
  const { globalMessage, recargar } = useMantenimiento()
  const { usuario, salir } = useSesion()
  const navegar = useNavigate()
  const [reintentando, setReintentando] = useState(false)

  const handleReintentar = async () => {
    setReintentando(true)
    try {
      await recargar()
    } finally {
      setReintentando(false)
    }
  }

  const esAdmin =
    usuario?.Rol === 'Duenio' || usuario?.Rol === 'Administrador'

  const handleIngresarComoAdmin = async () => {
    if (usuario) {
      await salir()
    }
    navegar('/ingresar?destino=/admin/mantenimiento')
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        backgroundColor: 'var(--fondo)',
        color: 'var(--texto)',
        textAlign: 'center',
      }}
    >
      <div
        className="tarjeta"
        style={{
          maxWidth: '540px',
          width: '100%',
          padding: '2.5rem',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(217, 119, 6, 0.15)',
            color: '#d97706',
            marginBottom: '1.5rem',
          }}
        >
          <AlertTriangle size={36} />
        </div>

        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>
          Sistema en Mantenimiento
        </h1>

        <p style={{ color: 'var(--texto-suave)', fontSize: '1rem', lineHeight: '1.5', marginBottom: '2rem' }}>
          {globalMessage || 'Estamos realizando tareas de mantenimiento programadas para mejorar el servicio. Por favor, volvé a intentar en unos minutos.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn--primario btn--ancho"
            onClick={() => void handleReintentar()}
            disabled={reintentando}
          >
            <RefreshCw size={18} className={reintentando ? 'girando' : undefined} />
            {reintentando ? 'Comprobando estado…' : 'Reintentar conexión'}
          </button>

          {esAdmin ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.75rem',
                marginTop: '1rem',
                padding: '1rem',
                borderRadius: '8px',
                backgroundColor: 'rgba(217, 119, 6, 0.08)',
                border: '1px solid rgba(217, 119, 6, 0.25)',
                width: '100%',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.875rem',
                  color: 'var(--texto)',
                }}
              >
                <ShieldAlert size={18} color="#d97706" />
                <span>
                  Sesión iniciada como <strong>{usuario?.Nombre}</strong> ({usuario?.Rol}). Tenés acceso para destrabar el sistema.
                </span>
              </div>
              <Link
                to="/admin/mantenimiento"
                className="btn btn--secundario btn--ancho"
              >
                Abrir Panel de Control de Mantenimiento
              </Link>
            </div>
          ) : (
            <div
              style={{
                marginTop: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--borde)',
                width: '100%',
              }}
            >
              <button
                type="button"
                className="btn btn--fantasma btn--chico btn--ancho"
                onClick={() => void handleIngresarComoAdmin()}
              >
                <LogIn size={16} />
                ¿Sos Administrador? Ingresá para restaurar el sistema
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
