import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './workspaceApi'

export function useResource<T>(loader: () => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{
    loader: () => Promise<T>
    version: number
    data: T | null
    error: string
  } | null>(null)
  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const current =
    state?.loader === loader && state.version === version ? state : null
  useEffect(() => {
    let active = true
    loader()
      .then((data) => {
        if (active) setState({ loader, version, data, error: '' })
      })
      .catch((err) => {
        if (active)
          setState({
            loader,
            version,
            data: null,
            error: errorMessage(err, 'Unable to load this section.'),
          })
      })
    return () => {
      active = false
    }
  }, [loader, version])
  return {
    data: current?.data ?? null,
    loading: !current,
    error: current?.error ?? '',
    reload,
  }
}
export const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString() : '—'
export const percent = (value: number) => Math.round(value * 100) + '%'
