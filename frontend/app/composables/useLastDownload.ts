import { useManagedDate } from './useManagedDate'

const KEY = 'nt1:wallet:last_download'

export default function useLastDownload() {
  const { mounted, date, now, clear } = useManagedDate(KEY)

  onMounted(mounted)

  return {
    date,
    now,
    clear,
  }
}
