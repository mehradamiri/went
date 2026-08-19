'use client'

import { useTransition } from 'react'
import { createPack } from '@/app/actions'
import { getCurrency } from '@/lib/currency'

export function AddPackSheet({
  currency,
  onClose,
  onDone,
}: {
  currency: string
  onClose: () => void
  onDone: (toast: string) => void
}) {
  const [pending, start] = useTransition()
  const cur = getCurrency(currency)

  return (
    <div
      className="sheet"
      // Backdrop taps close; taps inside the form must not bubble up to it.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        action={(formData) =>
          start(async () => {
            const res = await createPack(formData)
            onDone(res.toast)
          })
        }
      >
        <h2>New pack</h2>

        <div className="field">
          <label htmlFor="name">What is it</label>
          <input id="name" name="name" placeholder="Vinyasa yoga" required autoFocus />
        </div>

        <div className="field">
          <label htmlFor="teacher">Teacher or studio</label>
          <input id="teacher" name="teacher" placeholder="Studio Norte" />
        </div>

        <div className="pair">
          <div className="field">
            <label htmlFor="total">Sessions</label>
            <input id="total" name="total" type="number" min="1" step="1" placeholder="30" required />
          </div>
          <div className="field">
            <label htmlFor="price">
              Price paid (<bdi>{cur.symbol}</bdi>)
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step={cur.step}
              inputMode="numeric"
              placeholder={cur.placeholder}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="expiresAt">Expires</label>
          <input id="expiresAt" name="expiresAt" type="date" />
        </div>

        <button className="go" type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add pack'}
        </button>
        <button className="cancel" type="button" onClick={onClose}>
          Cancel
        </button>
      </form>
    </div>
  )
}
