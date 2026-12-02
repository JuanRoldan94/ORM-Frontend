import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { AlertTriangle, LogIn, UserPlus } from 'lucide-react'
import { Aviso, Campo, Cargando } from '../componentes/ui'
import { firebaseConfigurado } from '../firebase/config'
import { useMantenimiento } from '../mantenimiento/useMantenimiento'
import { useSesion } from '../sesion/contexto'

type Modo = 'login' | 'registro'

export function Ingresar() {
  const {
    usuario,
    cargandoSesion,
    errorSesion,
    limpiarErrorSesion,
    ingresarConEmail,
    registrarConEmail,
    ingresarConGoogle,
  } = useSesion()
  const { globalMaintenance, globalMessage } = useMantenimiento()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const destino = params.get('destino') || '/'

  const [modo, setModo] = useState<Modo>('login')
  const [nombre, setNombre] = useState('')
  const [mail, setMail] = useState('')
  const [contrasenia, setContrasenia] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [errorForm, setErrorForm] = useState<string | null>(null)

  if (!cargandoSesion && usuario) {
    return <Navigate to={destino} replace />
  }

  const cambiarModo = (nuevo: Modo) => {
    setModo(nuevo)
    setErrorForm(null)
    limpiarErrorSesion()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorForm(null)
    limpiarErrorSesion()
    setOcupado(true)
    try {
      if (modo === 'login') {
        await ingresarConEmail(mail, contrasenia)
      } else {
        await registrarConEmail(nombre, mail, contrasenia)
      }
      navegar(destino, { replace: true })
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo iniciar sesión')
    } finally {
      setOcupado(false)
    }
  }

  const handleGoogle = async () => {
    setErrorForm(null)
    limpiarErrorSesion()
    setOcupado(true)
    try {
      await ingresarConGoogle()
      navegar(destino, { replace: true })
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google')
    } finally {
      setOcupado(false)
    }
  }

  const mensajeError = errorForm ?? errorSesion

  return (
    <div className="ingreso">
      <div className="ingreso__tarjeta">
        <div className="ingreso__marca">
          <span className="marca__logo marca__logo--grande">ORM</span>
          <div>
            <h1>Organization Remiss Master</h1>
            <p>Despacho de viajes de la remisería</p>
          </div>
        </div>

        {globalMaintenance && (
          <Aviso tipo="info">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                <strong>Modo Mantenimiento activo:</strong> {globalMessage} Solo administradores pueden operar hasta restaurar el sistema.
              </span>
            </span>
          </Aviso>
        )}

        {!firebaseConfigurado ? (
          <Aviso>
            Falta configurar las credenciales de Firebase en el frontend. Definí{' '}
            <code>VITE_FIREBASE_API_KEY</code>, <code>VITE_FIREBASE_AUTH_DOMAIN</code>,{' '}
            <code>VITE_FIREBASE_PROJECT_ID</code> y <code>VITE_FIREBASE_APP_ID</code> en{' '}
            <code>ORM-Frontend/.env</code>.
          </Aviso>
        ) : cargandoSesion ? (
          <Cargando />
        ) : (
          <>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className={`btn btn--chico ${modo === 'login' ? 'btn--primario' : 'btn--fantasma'}`}
                style={{ flex: 1 }}
                disabled={ocupado}
                onClick={() => cambiarModo('login')}
              >
                <LogIn size={16} aria-hidden="true" />
                Iniciar sesión
              </button>
              <button
                type="button"
                className={`btn btn--chico ${modo === 'registro' ? 'btn--primario' : 'btn--fantasma'}`}
                style={{ flex: 1 }}
                disabled={ocupado}
                onClick={() => cambiarModo('registro')}
              >
                <UserPlus size={16} aria-hidden="true" />
                Crear cuenta
              </button>
            </div>

            {mensajeError && <Aviso>{mensajeError}</Aviso>}

            <form className="formulario" onSubmit={(e) => void handleSubmit(e)}>
              {modo === 'registro' && (
                <Campo etiqueta="Nombre y apellido">
                  <input
                    name="nombre"
                    type="text"
                    required
                    maxLength={191}
                    autoComplete="name"
                    placeholder="Ej: Carla Rinaldi"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    disabled={ocupado}
                  />
                </Campo>
              )}

              <Campo etiqueta="Correo electrónico">
                <input
                  name="mail"
                  type="email"
                  required
                  maxLength={191}
                  autoComplete="email"
                  placeholder="usuario@remiseriarafaela.com.ar"
                  value={mail}
                  onChange={(e) => setMail(e.target.value)}
                  disabled={ocupado}
                />
              </Campo>

              <Campo
                etiqueta="Contraseña"
                ayuda={modo === 'registro' ? 'Mínimo 6 caracteres.' : undefined}
              >
                <input
                  name="contrasenia"
                  type="password"
                  required
                  minLength={6}
                  maxLength={100}
                  autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
                  value={contrasenia}
                  onChange={(e) => setContrasenia(e.target.value)}
                  disabled={ocupado}
                />
              </Campo>

              <button
                type="submit"
                className="btn btn--primario btn--ancho"
                disabled={ocupado}
              >
                {ocupado
                  ? 'Ingresando…'
                  : modo === 'login'
                    ? 'Ingresar con correo'
                    : 'Registrarme e ingresar'}
              </button>
            </form>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                color: 'var(--texto-suave)',
                fontSize: '0.85rem',
              }}
            >
              <span style={{ flex: 1, height: '1px', background: 'var(--borde)' }} />
              o
              <span style={{ flex: 1, height: '1px', background: 'var(--borde)' }} />
            </div>

            <button
              type="button"
              className="btn btn--secundario btn--ancho"
              disabled={ocupado}
              onClick={() => void handleGoogle()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              Continuar con Google
            </button>
          </>
        )}
      </div>
    </div>
  )
}
