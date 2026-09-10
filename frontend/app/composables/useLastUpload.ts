import { useManagedDate } from './useManagedDate'

const KEY = 'nt1:wallet:last_upload'

export default function useLastUpload() {
  const { mounted, date, now, clear } = useManagedDate(KEY)

  onMounted(mounted)

  return {
    date,
    now,
    clear,
  }
}
