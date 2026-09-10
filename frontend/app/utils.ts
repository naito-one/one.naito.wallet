/**
 * Combine multiple Uint8Arrays into one
 */
export function concatenate(...uint8arrays: Uint8Array[]) {
  const totalLength = uint8arrays.reduce(
    (total, uint8array) => total + uint8array.byteLength,
    0,
  )

  const result = new Uint8Array(totalLength)

  let offset = 0
  uint8arrays.forEach((uint8array) => {
    result.set(uint8array, offset)
    offset += uint8array.byteLength
  })

  return result
}

/**
 * Modifies the given set by adding all elements of array to it
 * @returns The modified set
 */
export function addAll<T>(set: Set<T>, array: T[]): Set<T> {
  for (let i = 0, len = array.length; i < len; i++) set.add(array[i]!)
  return set
}
