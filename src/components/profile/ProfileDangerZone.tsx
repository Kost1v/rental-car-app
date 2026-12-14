import { Trash2 } from 'lucide-react'

interface ProfileDangerZoneProps {
  onDelete: () => void
}

function ProfileDangerZone({ onDelete }: ProfileDangerZoneProps) {
  return (
    <section className="mt-10 rounded-2xl border border-rose-200 bg-rose-50/40 p-6 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-rose-900">Видалити акаунт</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-rose-800/80">
            Видалення акаунта завершує активну сесію та очистить дані авторизації на цьому пристрої. Цю дію неможливо скасувати.
          </p>
        </div>
        <button
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 font-semibold text-white transition hover:bg-rose-700"
          onClick={onDelete}
          type="button"
        >
          <Trash2 className="h-4 w-4" /> Видалити акаунт
        </button>
      </div>
    </section>
  )
}

export default ProfileDangerZone
