import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import {
  Camera,
  CheckCircle2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'
import './BookingsStyles/AdminLiveScanner.css'

function playScanBeep(success = true) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = success ? 1046 : 320
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.15)
    setTimeout(() => ctx.close().catch(() => {}), 220)
  } catch {
    // ignore audio restrictions
  }
}

function decodeVideoFrame(video, canvas, fullFrame = false) {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return null

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  if (fullFrame) {
    const scale = Math.min(1, 560 / Math.max(vw, vh))
    const w = Math.max(1, Math.round(vw * scale))
    const h = Math.max(1, Math.round(vh * scale))
    canvas.width = w
    canvas.height = h
    ctx.drawImage(video, 0, 0, w, h)
    const imageData = ctx.getImageData(0, 0, w, h)
    return jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' })?.data || null
  }

  // Crop center square region for sharper product-style QR detection
  const cropSize = Math.round(Math.min(vw, vh) * 0.72)
  const sx = Math.round((vw - cropSize) / 2)
  const sy = Math.round((vh - cropSize) / 2)
  const target = Math.min(480, cropSize)
  canvas.width = target
  canvas.height = target
  ctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, target, target)
  const imageData = ctx.getImageData(0, 0, target, target)
  return jsQR(imageData.data, target, target, { inversionAttempts: 'attemptBoth' })?.data || null
}

async function openCameraStream(facingMode) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    })
  } catch {
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }
}

export default function AdminLiveScanner({
  expectedFlight = '',
  scanResult = null,
  onScan,
  onClearResult,
  onUndoCheckIn,
  autoStart = true,
}) {
  const [manualCode, setManualCode] = useState('')
  const [cameraOn, setCameraOn] = useState(autoStart)
  const [facingMode, setFacingMode] = useState('environment')
  const [soundOn, setSoundOn] = useState(true)
  const [isChecking, setIsChecking] = useState(false)
  const [cameraStatus, setCameraStatus] = useState('starting')
  const [cameraError, setCameraError] = useState('')
  const [flashHit, setFlashHit] = useState(false)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const detectorRef = useRef(null)
  const busyRef = useRef(false)
  const lastCodeRef = useRef({ value: '', time: 0 })
  const scanPausedRef = useRef(false)
  const submitRef = useRef(null)

  const isSecure = typeof window === 'undefined' ? true : window.isSecureContext
  const hasCameraApi = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

  const submitScannedCode = useCallback(
    async (rawCode) => {
      const clean = String(rawCode || '').trim()
      if (!clean || busyRef.current) return

      busyRef.current = true
      setIsChecking(true)
      setManualCode(clean)
      try {
        const res = await onScan(clean, expectedFlight || false)
        if (soundOn) playScanBeep(Boolean(res?.success))
      } finally {
        busyRef.current = false
        setIsChecking(false)
      }
    },
    [expectedFlight, onScan, soundOn],
  )

  useEffect(() => {
    scanPausedRef.current = Boolean(scanResult) || isChecking
  }, [scanResult, isChecking])

  useEffect(() => {
    submitRef.current = submitScannedCode
  }, [submitScannedCode])

  const effectiveStatus = !cameraOn
    ? 'paused'
    : !isSecure || !hasCameraApi
      ? 'blocked'
      : cameraStatus

  const effectiveError =
    !isSecure || !hasCameraApi
      ? 'Phone browsers block live camera on plain HTTP. Open Admin over https:// and tap Proceed.'
      : cameraError

  useEffect(() => {
    if (!cameraOn || !isSecure || !hasCameraApi) {
      return undefined
    }

    let stream = null
    let timer = null
    let cancelled = false
    let tickCount = 0

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas')
    }

    if (!detectorRef.current && typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] })
      } catch {
        detectorRef.current = null
      }
    }

    const startLiveFeed = async () => {
      setCameraStatus('starting')
      setCameraError('')
      try {
        stream = await openCameraStream(facingMode)
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play().catch(() => {})
        setCameraStatus('live')

        const scanTick = async () => {
          if (cancelled) return
          const el = videoRef.current

          if (el && !scanPausedRef.current && el.readyState >= 2 && el.videoWidth > 0) {
            let detected = null

            if (detectorRef.current) {
              try {
                const hits = await detectorRef.current.detect(el)
                detected = hits?.[0]?.rawValue || null
              } catch {
                detectorRef.current = null
              }
            }

            if (!detected) {
              tickCount += 1
              detected = decodeVideoFrame(el, canvasRef.current, tickCount % 3 === 0)
            }

            if (detected) {
              const now = Date.now()
              const isDuplicate =
                lastCodeRef.current.value === detected && now - lastCodeRef.current.time < 2500
              if (!isDuplicate) {
                lastCodeRef.current = { value: detected, time: now }
                setFlashHit(true)
                setTimeout(() => {
                  if (!cancelled) setFlashHit(false)
                }, 550)
                await submitRef.current?.(detected)
              }
            }
          }

          if (!cancelled) {
            timer = setTimeout(scanTick, 150)
          }
        }

        timer = setTimeout(scanTick, 180)
      } catch {
        if (cancelled) return
        setCameraStatus('blocked')
        setCameraError('Camera permission denied or no camera found. Allow camera access and tap Retry.')
      }
    }

    startLiveFeed()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      if (stream) stream.getTracks().forEach((t) => t.stop())
    }
  }, [cameraOn, facingMode, hasCameraApi, isSecure])

  const handleManualSubmit = async (e) => {
    e.preventDefault()
    if (!manualCode.trim()) return
    await submitScannedCode(manualCode)
  }

  const handleScanNext = () => {
    lastCodeRef.current = { value: '', time: 0 }
    setManualCode('')
    onClearResult?.()
    if (!cameraOn) setCameraOn(true)
  }

  const resultTone = !scanResult
    ? ''
    : scanResult.alreadyCheckedIn
      ? 'is-warn'
      : scanResult.success
        ? 'is-ok'
        : 'is-err'

  return (
    <div className="als-wrap">
      <div className="als-camera-card">
        <div className="als-toolbar">
          <span className={`als-status-pill is-${effectiveStatus}`}>
            <span className="als-status-dot" aria-hidden="true" />
            {effectiveStatus === 'live'
              ? scanResult
                ? 'Scanned · Ready for Next'
                : 'Live QR Scanner Active'
              : effectiveStatus === 'starting'
                ? 'Starting Camera...'
                : effectiveStatus === 'paused'
                  ? 'Camera Paused'
                  : 'Camera Unavailable'}
          </span>

          <div className="als-toolbar__actions">
            <button
              type="button"
              className="als-icon-btn"
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? 'Mute scanner beep' : 'Enable scanner beep'}
              aria-label={soundOn ? 'Mute scanner beep' : 'Enable scanner beep'}
            >
              {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
              <span>{soundOn ? 'Beep On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              className="als-icon-btn"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              title="Switch front/back camera"
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              className={`als-icon-btn ${cameraOn ? '' : 'is-start'}`}
              onClick={() => setCameraOn((v) => !v)}
            >
              {cameraOn ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              <span>{cameraOn ? 'Pause' : 'Start'}</span>
            </button>
          </div>
        </div>

        <div className={`als-viewport ${flashHit ? 'is-detected' : ''}`}>
          <video ref={videoRef} autoPlay playsInline muted />

          {effectiveStatus === 'live' && (
            <div className="als-reticle-overlay" aria-hidden="true">
              <div className={`als-scan-box ${scanResult ? 'is-paused' : ''}`}>
                <span className="als-corner tl" />
                <span className="als-corner tr" />
                <span className="als-corner bl" />
                <span className="als-corner br" />
                {!scanResult && <span className="als-laser" />}
              </div>
              <span className="als-hint-chip">
                {scanResult
                  ? 'Tap "Scan Next Ticket" to continue'
                  : 'Hold boarding pass QR inside the frame'}
              </span>
            </div>
          )}

          {effectiveStatus !== 'live' && (
            <div className="als-placeholder">
              <Camera size={30} aria-hidden="true" />
              <p>
                {effectiveStatus === 'starting'
                  ? 'Requesting live camera access...'
                  : effectiveStatus === 'paused'
                    ? 'Camera scanner is paused.'
                    : effectiveError}
              </p>
              {effectiveStatus !== 'starting' && (
                <button
                  type="button"
                  className="als-retry-btn"
                  onClick={() => {
                    setCameraOn(false)
                    setTimeout(() => setCameraOn(true), 40)
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{effectiveStatus === 'paused' ? 'Resume Camera' : 'Retry Camera'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <form className="als-manual-form" onSubmit={handleManualSubmit}>
          <div className="als-manual-input">
            <ScanLine size={16} aria-hidden="true" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Scan via USB scanner or enter PNR (e.g. SF5254)"
              aria-label="Ticket QR token or PNR"
            />
          </div>
          <button type="submit" disabled={isChecking || !manualCode.trim()}>
            {isChecking ? 'Checking...' : 'Check In'}
          </button>
        </form>
      </div>

      {scanResult && (
        <div className={`als-result ${resultTone}`} role="status">
          <div className="als-result__head">
            <div className="als-result__title">
              {scanResult.success ? (
                <CheckCircle2 size={20} aria-hidden="true" />
              ) : (
                <XCircle size={20} aria-hidden="true" />
              )}
              <div>
                <span className="als-result__badge">
                  {scanResult.alreadyCheckedIn
                    ? 'ALREADY CHECKED IN'
                    : scanResult.success
                      ? 'BOARDING APPROVED · CHECKED IN'
                      : 'VERIFICATION FAILED'}
                </span>
                <strong>{scanResult.message}</strong>
              </div>
            </div>
          </div>

          {scanResult.booking && (
            <div className="als-result__grid">
              <div>
                <small>Passenger</small>
                <strong>{scanResult.booking.passenger}</strong>
              </div>
              <div>
                <small>PNR</small>
                <strong>{scanResult.booking.pnr}</strong>
              </div>
              <div>
                <small>Flight &amp; Route</small>
                <strong>
                  {scanResult.booking.flightNumber} ({scanResult.booking.origin?.code} →{' '}
                  {scanResult.booking.destination?.code})
                </strong>
              </div>
              <div>
                <small>Seat &amp; Class</small>
                <strong>
                  {scanResult.booking.seat} · {scanResult.booking.travelClass}
                </strong>
              </div>
              <div>
                <small>ID Credential</small>
                <strong>
                  {(scanResult.booking.travelDocument?.type || 'ID').toUpperCase()}{' '}
                  {scanResult.booking.travelDocument?.number || 'Not provided'}
                </strong>
              </div>
              <div>
                <small>Travel Date</small>
                <strong>
                  {scanResult.booking.date} · {scanResult.booking.time}
                </strong>
              </div>
            </div>
          )}

          <div className="als-result__actions">
            <button type="button" className="als-next-btn" onClick={handleScanNext}>
              <ScanLine size={16} aria-hidden="true" />
              <span>Scan Next Ticket</span>
            </button>

            {scanResult.booking?.checkedIn && onUndoCheckIn && (
              <button
                type="button"
                className="als-undo-btn"
                onClick={() => onUndoCheckIn(scanResult.booking)}
              >
                Undo Check-In
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
