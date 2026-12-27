import { useState } from 'react'
import { Choices } from '../../components/Choices'
import { newId } from '../../lib/id'
import { bigButton, ScreenFrame, textInput } from './components'
import { GuidanceInput } from './Guidance'
import { GROUPS, MAX_NAME, sameName, withGuidance } from './log'
import type { Exercise, Log } from './types'

interface EditExerciseScreenProps {
  log: Log
  /** Left out for a new exercise. */
  exercise?: Exercise
  suggestedName?: string
  onBack: () => void
  onSave: (exercise: Exercise) => void
}

export function EditExerciseScreen(props: EditExerciseScreenProps) {
  const { log, exercise, suggestedName = '', onBack, onSave } = props
  const [name, setName] = useState(exercise?.name ?? suggestedName)
  const [group, setGroup] = useState(exercise?.group ?? '')
  const [guidance, setGuidance] = useState(exercise?.guidance ?? '')
  const isTaken = log.exercises.some((e) => e.id !== exercise?.id && sameName(e.name, name))
  const groups = [...new Set([...GROUPS, ...log.exercises.map((e) => e.group)])]

  return (
    <ScreenFrame
      title={exercise ? 'Edit exercise' : 'New exercise'}
      onBack={onBack}
      footer={
        <button
          type="button"
          disabled={name.trim() === '' || group === '' || isTaken}
          onClick={() =>
            onSave(withGuidance({ id: exercise?.id ?? newId(), name: name.trim(), group }, guidance.trim()))
          }
          className={`${bigButton} bg-work`}
        >
          Save exercise
        </button>
      }
    >
      <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
        Name
        <input
          type="text"
          value={name}
          autoFocus={name === ''}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          autoCapitalize="sentences"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_NAME}
          className={textInput}
        />
      </label>
      {isTaken && (
        <p role="alert" className="text-lg text-danger">
          You already have an exercise with this name.
        </p>
      )}
      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Muscle group</h2>
        <Choices
          label="Muscle group"
          options={groups.map((g) => ({ id: g, label: g }))}
          value={group}
          onChange={setGroup}
          className="grid-cols-2"
        />
      </section>
      <GuidanceInput value={guidance} onChange={setGuidance} />
    </ScreenFrame>
  )
}
