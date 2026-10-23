// Export the budgetbakers Wallet web app's data to the JSON Naito Wallet imports
//
// Paste into the browser console on web.budgetbakers.com while logged in, after the app has finished syncing.
// The app keeps a PouchDB replica of the account's CouchDB database in IndexedDB. We find it among the `_pouch_*`
// databases, keep the winning revision of every document, group them by `reservedModelType`, and download the result.
;(async () => {
  const request = (r) =>
    new Promise((resolve, reject) => {
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })

  async function readAll(name) {
    const db = await request(indexedDB.open(name))
    const stores = [...db.objectStoreNames]
    if (!stores.includes('by-sequence') || !stores.includes('document-store')) {
      db.close()
      return null
    }
    const tx = db.transaction(['by-sequence', 'document-store'], 'readonly')
    const [revisions, metadata] = await Promise.all([
      request(tx.objectStore('by-sequence').getAll()),
      request(tx.objectStore('document-store').getAll()),
    ])
    db.close()
    return { revisions, metadata }
  }

  const names = (await indexedDB.databases())
    .map((db) => db.name)
    .filter((name) => name.startsWith('_pouch_'))

  // the view indexes PouchDB builds are databases too, so pick the one holding the most budgetbakers documents
  let best = null
  for (const name of names) {
    const contents = await readAll(name)
    const modelled =
      contents?.revisions.filter((doc) => doc.reservedModelType).length ?? 0
    console.log(`${name}: ${modelled} budgetbakers revisions`)
    if (modelled > (best?.modelled ?? 0)) {
      best = { name, modelled, ...contents }
    }
  }
  if (!best) {
    throw new Error(
      'No PouchDB database with budgetbakers documents. Is the app open and synced?',
    )
  }

  // by-sequence holds every revision ever written, so an edited document appears several times and a deleted one
  // still has its live revisions beside the deletion
  const winning = new Set(
    best.metadata.map((meta) => `${meta.id}::${meta.winningRev}`),
  )
  const grouped = {}
  for (const doc of best.revisions) {
    if (doc.reservedModelType && winning.has(doc._doc_id_rev)) {
      ;(grouped[doc.reservedModelType] ??= []).push(doc)
    }
  }

  const counts = Object.fromEntries(
    Object.entries(grouped).map(([type, docs]) => [type, docs.length]),
  )
  console.log(`Exporting ${best.name}`, counts)

  const blob = new Blob([JSON.stringify(grouped)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `budgetbakers-export_${new Date().toISOString().slice(0, 10)}.json`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(link.href)
})()
