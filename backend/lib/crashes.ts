import log from './log'

// Node would print an uncaught error as it is, and a database error's message holds the query and its parameters. so we write it through the log, then end the process as Node would
for (const event of ['uncaughtException', 'unhandledRejection'] as const) {
  process.on(event, (err) => {
    log.error(
      err,
      `Crashed on an ${event === 'uncaughtException' ? 'uncaught error' : 'unhandled rejection'}`,
    )
    process.exit(1)
  })
}
