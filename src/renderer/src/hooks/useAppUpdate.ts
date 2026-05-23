/**
 * Checks GitHub releases for a newer version and returns update info.
 * Set GITHUB_RELEASES_URL to your repo's API endpoint to enable.
 * e.g. https://api.github.com/repos/YOUR_USERNAME/twinmind/releases/latest
 */

import { useState, useEffect } from 'react'

// Set this to your GitHub releases API URL to enable update checks
const GITHUB_RELEASES_URL = ''

// Current app version — bump this with each release
export const APP_VERSION = '1.0.0'

export interface UpdateInfo {
  available: boolean
  latestVersion: string
  downloadUrl: string
  releaseNotes: string
}

export function useAppUpdate() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!GITHUB_RELEASES_URL) return

    const DISMISSED_KEY = `tm:update_dismissed_v`

    const check = async () => {
      try {
        const res = await fetch(GITHUB_RELEASES_URL)
        if (!res.ok) return
        const data = await res.json() as {
          tag_name: string
          body: string
          assets: Array<{ name: string; browser_download_url: string }>
        }

        const latestVersion = data.tag_name.replace(/^v/, '')
        if (latestVersion === APP_VERSION) return

        // Only show once per version (dismissed by user)
        const dismissedVersion = localStorage.getItem(DISMISSED_KEY)
        if (dismissedVersion === latestVersion) {
          setDismissed(true)
          return
        }

        // Find the APK asset
        const apkAsset = data.assets.find(a => a.name.endsWith('.apk'))
        if (!apkAsset) return

        setUpdate({
          available: true,
          latestVersion,
          downloadUrl: apkAsset.browser_download_url,
          releaseNotes: (data.body ?? '').slice(0, 200),
        })
      } catch {
        // Silently ignore — update check is non-critical
      }
    }

    // Check on mount, then every 6 hours
    check()
    const interval = setInterval(check, 6 * 60 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const dismiss = () => {
    if (update) {
      localStorage.setItem(`tm:update_dismissed_v`, update.latestVersion)
    }
    setDismissed(true)
  }

  const openDownload = () => {
    if (update?.downloadUrl) {
      window.open(update.downloadUrl, '_blank')
    }
  }

  return {
    update: dismissed ? null : update,
    dismiss,
    openDownload,
  }
}
