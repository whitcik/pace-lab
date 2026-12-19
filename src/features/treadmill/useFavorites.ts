import { useState } from 'react'
import { paceScale } from '../../domain/treadmill'

const { min, max } = paceScale
const favoritesKey = 'pacelab-treadmill-favorites-v1'

function readFavorites(): number[] {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
    if (Array.isArray(saved)) return saved.filter((n) => Number.isFinite(n) && n >= min && n <= max)
  } catch {
    // The converter also works without browser storage.
  }
  return []
}

export function useFavorites() {
  const [{ favorites, storageError }, setState] = useState(() => ({
    favorites: readFavorites(),
    storageError: false,
  }))
  function toggleFavorite(value: number) {
    const next = favorites.includes(value)
      ? favorites.filter((n) => n !== value)
      : [value, ...favorites]
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next))
      setState({ favorites: next, storageError: false })
    } catch {
      setState({ favorites: next, storageError: true })
    }
  }

  return { favorites, storageError, toggleFavorite }
}
