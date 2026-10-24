export default function useIsDev() {
  return import.meta.appEnv !== 'prod'
}
