import { useState } from 'react'

import {
  removeSavedProperty,
  saveProperty,
} from '../../server/saved-properties'

export type SavePropertyButtonProps = {
  propertyId: string
  initiallySaved: boolean
}

const updateFailureMessage =
  'We could not update your shortlist. Nothing was changed. Please try again.'

export function SavePropertyButton({
  propertyId,
  initiallySaved,
}: SavePropertyButtonProps) {
  const [saved, setSaved] = useState(initiallySaved)
  const [pending, setPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleClick() {
    if (pending || !propertyId) return

    setErrorMessage('')
    setPending(true)

    try {
      // The server identifies the user; send only the property ID.
      if (saved) {
        const result = await removeSavedProperty({ data: { propertyId } })
        if (!result.ok) {
          setErrorMessage(updateFailureMessage)
          return
        }

        setSaved(false)
      } else {
        const result = await saveProperty({ data: { propertyId } })
        if (!result.ok) {
          setErrorMessage(updateFailureMessage)
          return
        }

        setSaved(true)
      }
    } catch {
      setErrorMessage(updateFailureMessage)
    } finally {
      setPending(false)
    }
  }

  const buttonLabel = pending
    ? saved
      ? 'Removing…'
      : 'Saving…'
    : saved
      ? 'Saved — Remove'
      : 'Save'

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        aria-pressed={saved}
        aria-busy={pending}
        onClick={handleClick}
      >
        {buttonLabel}
      </button>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </div>
  )
}
