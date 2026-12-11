import { useState } from 'react'
import { removeSavedProperty, saveProperty } from '../../server/saved-properties'

/**
 * Save or remove one listing on the signed-in investor's private shortlist.
 *
 * The button only knows which listing it is for. It never sends a user id: the
 * server functions read the signed-in user from the session. What keeps one
 * investor's shortlist away from another is that server code and the database
 * row rules, not this button.
 *
 * The label flips only after the server says it worked. The server functions
 * report failure by returning { ok: false }, not by throwing, so the result is
 * checked. A thrown error (for example a network failure) is handled the same way.
 */
type SavePropertyButtonProps = {
  propertyId: string
  initiallySaved: boolean
  /** Called after the server confirms a remove, so a list that shows this property can refresh. */
  onRemoved?: () => void
}

const FAILURE_MESSAGE = 'We could not update your shortlist. Nothing was changed. Please try again.'

export function SavePropertyButton({ propertyId, initiallySaved, onRemoved }: SavePropertyButtonProps) {
  const [saved, setSaved] = useState(initiallySaved)
  const [pending, setPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function onClick() {
    if (pending || !propertyId) return
    setPending(true)
    setErrorMessage('')
    try {
      const result = saved
        ? await removeSavedProperty({ data: { propertyId } })
        : await saveProperty({ data: { propertyId } })
      if (result.ok) {
        const wasSaved = saved
        setSaved(!saved)
        if (wasSaved) onRemoved?.()
      } else {
        setErrorMessage(FAILURE_MESSAGE)
      }
    } catch {
      setErrorMessage(FAILURE_MESSAGE)
    } finally {
      setPending(false)
    }
  }

  let label = saved ? 'Saved - Remove' : 'Save'
  if (pending) label = saved ? 'Removing...' : 'Saving...'

  return (
    <div className="grid gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={saved}
        aria-busy={pending}
        className="dash-button justify-self-start"
      >
        {label}
      </button>
      {errorMessage ? (
        <p role="alert" className="m-0 text-sm font-medium text-[#b42318]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
