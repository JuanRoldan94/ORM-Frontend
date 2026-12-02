import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { api } from '../api'
import { mensajeDeError, registrarProveedorToken } from '../api/http'
import type { Usuario } from '../api/tipos'
import { auth, googleProvider } from '../firebase/config'
import { SesionContexto, type Sesion, type UsuarioSesion } from './contexto'

function aUsuarioSesion(u: Usuario): UsuarioSesion {
  return {
    IdUsuario: u.IdUsuario,
    Nombre: u.Nombre,
    Mail: u.Mail,
    Rol: u.Rol,
  }
}

function traducirErrorFirebase(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Correo o contraseña incorrectos.'
      case 'auth/invalid-email':
        return 'El formato del correo electrónico no es válido.'
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta registrada con ese correo electrónico.'
      case 'auth/weak-password':
        return 'La contraseña debe tener al menos 6 caracteres.'
      case 'auth/too-many-requests':
        return 'Demasiados intentos fallidos. Esperá unos minutos antes de volver a intentar.'
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Se cerró la ventana de inicio de sesión con Google.'
      case 'auth/popup-blocked':
        return 'El navegador bloqueó la ventana emergente de Google. Habilitá los pop-ups e intentá de nuevo.'
      case 'auth/network-request-failed':
        return 'Error de red al conectar con Firebase. Verificá tu conexión a internet.'
      case 'auth/user-disabled':
        return 'Esta cuenta fue deshabilitada en Firebase.'
      case 'auth/configuration-not-found':
        return 'Firebase Authentication aún no fue activado en Firebase Console para este proyecto. Entrá a Authentication → Comenzar y habilitá Correo/Contraseña y Google.'
      case 'auth/operation-not-allowed':
        return 'Este método de inicio de sesión no está habilitado en Firebase Console (Authentication → Sign-in method).'
      default:
        break
    }
  }
  return mensajeDeError(error)
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null)
  const [cargandoSesion, setCargandoSesion] = useState(() => Boolean(auth))
  const [errorSesion, setErrorSesion] = useState<string | null>(null)
  const omitirAutoSyncRef = useRef(false)

  const sincronizarConBackend = useCallback(async (fbUser: User) => {
    const token = await fbUser.getIdToken()
    const usuarioDb = await api.auth.session(token)
    setUsuario(aUsuarioSesion(usuarioDb))
    setErrorSesion(null)
  }, [])

  useEffect(() => {
    if (!auth) {
      registrarProveedorToken(null)
      return
    }

    const clienteAuth = auth
    const desuscribir = onAuthStateChanged(clienteAuth, (fbUser) => {
      if (!fbUser) {
        registrarProveedorToken(null)
        setUsuario(null)
        setCargandoSesion(false)
        return
      }

      registrarProveedorToken(() => fbUser.getIdToken())

      if (omitirAutoSyncRef.current) {
        return
      }

      void sincronizarConBackend(fbUser)
        .catch(async (err: unknown) => {
          setErrorSesion(traducirErrorFirebase(err))
          setUsuario(null)
          registrarProveedorToken(null)
          try {
            await signOut(clienteAuth)
          } catch {
            // ignorar error al limpiar sesión
          }
        })
        .finally(() => {
          setCargandoSesion(false)
        })
    })

    return () => {
      desuscribir()
      registrarProveedorToken(null)
    }
  }, [sincronizarConBackend])

  const ingresarConEmail = useCallback(
    async (mail: string, contrasenia: string) => {
      if (!auth) {
        throw new Error('Firebase Auth no está configurado en el frontend.')
      }
      setErrorSesion(null)
      try {
        const cred = await signInWithEmailAndPassword(auth, mail.trim(), contrasenia)
        registrarProveedorToken(() => cred.user.getIdToken())
        await sincronizarConBackend(cred.user)
      } catch (error) {
        const mensaje = traducirErrorFirebase(error)
        setErrorSesion(mensaje)
        throw new Error(mensaje)
      }
    },
    [sincronizarConBackend],
  )

  const registrarConEmail = useCallback(
    async (nombre: string, mail: string, contrasenia: string) => {
      if (!auth) {
        throw new Error('Firebase Auth no está configurado en el frontend.')
      }
      setErrorSesion(null)
      omitirAutoSyncRef.current = true
      try {
        const cred = await createUserWithEmailAndPassword(auth, mail.trim(), contrasenia)
        if (nombre.trim()) {
          await updateProfile(cred.user, { displayName: nombre.trim() })
        }
        // Forzar refresco del token para incluir displayName en los claims antes de crear el usuario en MySQL
        const tokenFresco = await cred.user.getIdToken(true)
        registrarProveedorToken(() => cred.user.getIdToken())
        const usuarioDb = await api.auth.session(tokenFresco)
        setUsuario(aUsuarioSesion(usuarioDb))
        setCargandoSesion(false)
      } catch (error) {
        const mensaje = traducirErrorFirebase(error)
        setErrorSesion(mensaje)
        if (auth.currentUser) {
          try {
            await signOut(auth)
          } catch {
            // ignorar
          }
        }
        throw new Error(mensaje)
      } finally {
        omitirAutoSyncRef.current = false
      }
    },
    [],
  )

  const ingresarConGoogle = useCallback(async () => {
    if (!auth || !googleProvider) {
      throw new Error('Firebase Auth no está configurado en el frontend.')
    }
    setErrorSesion(null)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      registrarProveedorToken(() => cred.user.getIdToken())
      await sincronizarConBackend(cred.user)
    } catch (error) {
      const mensaje = traducirErrorFirebase(error)
      setErrorSesion(mensaje)
      throw new Error(mensaje)
    }
  }, [sincronizarConBackend])

  const salir = useCallback(async () => {
    registrarProveedorToken(null)
    setUsuario(null)
    setErrorSesion(null)
    if (auth) {
      await signOut(auth)
    }
  }, [])

  const limpiarErrorSesion = useCallback(() => setErrorSesion(null), [])

  const sesion = useMemo<Sesion>(
    () => ({
      usuario,
      cargandoSesion,
      errorSesion,
      limpiarErrorSesion,
      ingresarConEmail,
      registrarConEmail,
      ingresarConGoogle,
      salir,
    }),
    [
      usuario,
      cargandoSesion,
      errorSesion,
      limpiarErrorSesion,
      ingresarConEmail,
      registrarConEmail,
      ingresarConGoogle,
      salir,
    ],
  )

  return <SesionContexto.Provider value={sesion}>{children}</SesionContexto.Provider>
}
