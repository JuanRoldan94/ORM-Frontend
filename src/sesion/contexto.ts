import { createContext, useContext } from 'react'
import type { Usuario } from '../api/tipos'

export type UsuarioSesion = Pick<Usuario, 'IdUsuario' | 'Nombre' | 'Mail' | 'Rol'>

export interface Sesion {
  usuario: UsuarioSesion | null
  cargandoSesion: boolean
  errorSesion: string | null
  limpiarErrorSesion: () => void
  ingresarConEmail: (mail: string, contrasenia: string) => Promise<void>
  registrarConEmail: (nombre: string, mail: string, contrasenia: string) => Promise<void>
  ingresarConGoogle: () => Promise<void>
  salir: () => Promise<void>
}

export const SesionContexto = createContext<Sesion | null>(null)

export function useSesion() {
  const sesion = useContext(SesionContexto)
  if (!sesion) throw new Error('useSesion debe usarse dentro de <SesionProvider>')
  return sesion
}
