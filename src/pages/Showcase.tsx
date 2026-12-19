import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { uiText } from '../content'

export function Showcase() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [qr, setQr] = useState('')
  const inFrame = window.self !== window.top
  const level = params.get('seviye')
  const card = params.get('kart')

  useEffect(() => {
    if (window.innerWidth <= 520 || inFrame) return
    const url = `${window.location.origin}/?vitrin=1`
    void QRCode.toDataURL(url, { width: 240, margin: 4, color: { dark: '#111827', light: '#FFFFFF' }, errorCorrectionLevel: 'H' }).then(setQr).catch(() => setQr(''))
  }, [card, inFrame, level])

  return <main className="phone-stage showcase-stage">
    <section className="phone showcase-card">
      <span className="wordmark">{uiText.brand}</span>
      <h1>{uiText.showcase.title}</h1>
      <p>{uiText.showcase.body}</p>
      <button type="button" className="button primary showcase-start" onClick={() => {
        const next = new URLSearchParams(params)
        next.set('vitrin', 'play')
        navigate(`/demo${next.size ? `?${next}` : ''}`, { replace: true })
      }}>{uiText.showcase.start}</button>
      {qr && <aside className="showcase-qr"><img src={qr} alt="Telefonda açmak için QR kod" /><strong>{uiText.showcase.phone}</strong><small>{window.location.origin}/?vitrin=1</small></aside>}
    </section>
  </main>
}
