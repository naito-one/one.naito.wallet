# VPS disk benchmark

This procedure measures whether the VPS disk can carry BTCPay's Bitcoin node and Naito Wallet at the same time. The VPS Lite runs of November 2026 are summarised in `decisions.md`, and their data is on the VPS in `/root/disk-benchmark/`, to compare with a run on VPS Cloud.

## The question

Naito Wallet's write load is small, so throughput is not the risk. The risk is latency. While bitcoind connects a block it saturates the disk, and every Postgres commit and every read that misses the cache waits behind it. Login, key and sync endpoints have to answer like any other web app's, so we measure how long a commit and a read take while bitcoind connects a block.

The disk passes if, inside the window from the moment bitcoind sees a new block's header to its `UpdateTip`:

- a commit, an 8 KiB synchronous write, stays under 30 ms at p99 and under 100 ms at p99.9
- a random 8 KiB read stays under the same limits

A request waits on the disk up to three times: one commit and up to two reads that miss the cache. Three 30 ms waits leave about 100 ms of a 200 ms p99 for the network, TLS and the app. The p99.9 limit catches stalls that hit several waits of one request at once.

The node passes if it connects each block within 2 minutes of seeing its header, which keeps BTCPay's confirmations close to the network's.

## What we know so far

Measured on 2026-11-09 after the copy from the desktop:

- catching up 6 blocks back to back with a cold cache, the node connected one every 95 s
- at the tip, with the cache warm, block 975,212 took 71 s from `Saw new header` to `UpdateTip`
- `/proc/pressure/io` showed `full` between 66 % and 83 % during catch-up, meaning that all processes waited on the disk for most of that time
- in its first 20 minutes, bitcoind read 59 GB in 267,000 requests, about 220 KiB each, and wrote 0.8 GB. At about 50 MB/s while saturated, the disk's limit may be bandwidth rather than IOPS
- bitcoind used 4 % of the CPU
- the disk reports itself as rotational (`/sys/block/sda/queue/rotational` is 1), with no I/O scheduler
- swap lives on the same disk, with 1.5 GB of the 4 GB in use

## Wallet load

The figures come from the measured wallet in [Why 100 MB is enough](https://naito.one/wallet/docs/your-account/subscription#why-100-mb-is-enough), whose busiest year had 420 records and 183 record labels.

| Step                                                                                                                                  | Writes per account per year |
| ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 603 rows entered in the busiest year                                                                                                  | 603                         |
| A quarter of them deleted                                                                                                             | + 151                       |
| Each one edited once                                                                                                                  | + 603                       |
| 50 % more for heavier use, as in [Why 100 MB is enough](https://naito.one/wallet/docs/your-account/subscription#why-100-mb-is-enough) | 2,035 per wallet            |
| Two wallets per account                                                                                                               | **about 4,070**             |

That is about 11 writes per account per day. We count every row as its own commit, which overstates the load: the server stores each batch a client sends in one transaction.

At 5,000 accounts, the figure `self-hosting.md` sizes the disk for, that is 55,000 commits a day. If the busiest hour takes a fifth of them, it carries 11,000 commits, about 3 per second, and short bursts reach perhaps 10 per second. The benchmark runs 20 commits and 20 cache-missing reads per second, twice that burst, which also covers 10,000 accounts.

## How the run is built

- **bitcoind keeps running.** Stopping it would leave it down after a reboot, since its restart policy is `unless-stopped`, and a forced stop risks the only chainstate on the VPS. The latency outside block windows serves as the baseline.
- **The load is open-loop.** fio sends I/Os at Poisson-distributed times with up to 16 in flight, so a stall delays every request that arrives during it, as it would delay real clients. A closed loop would wait out the stall and log it once.
- **The commit job overwrites a written file,** like Postgres overwrites its recycled WAL segments. Writing into a new file would add extent allocation to every commit.
- **The read file is 32 GB,** so the host's cache can't hold it. Both files are written in full before the measurement starts.
- **fio runs in 15-minute chunks,** each with its own logs, because fio writes its latency logs only when it exits. An interrupted run loses one chunk at most.
- **The run stops after 15 blocks or 4 hours,** whichever comes first, and holds the apt timers meanwhile so no upgrade restarts Docker.
- **A monitor records every second** bitcoind's I/O, the system's I/O pressure, swap traffic, CPU steal, the disk's completed reads, writes and discards, its queue depth, direct reclaim and free memory, and in a second log the I/O of every container. Together with `docker events`, these trace each stall to a container, to memory reclaim, or to nothing on the VPS.
- **One script runs everything as a systemd unit,** so it survives the SSH session, and removes the 36 GB of test files however it ends.

## Before starting

1. Keep the desktop's copy of `blocks` and `chainstate` until this is done.
2. Check that the run, up to 4 hours plus about 15 minutes to write the files, ends before any Coolify backup scheduled for the night. Root's crontab is empty so far.
3. Install fio without letting `needrestart` restart services. If an apt run is going on, apt-get fails on its lock, so wait and try again:

   ```bash
   sudo NEEDRESTART_MODE=l apt-get install -y fio
   ```

4. Check that the node is at the tip, `blocks` equal to `headers`, and that 40 GB are free:

   ```bash
   sudo docker exec btcpayserver_bitcoind bitcoin-cli -datadir=/home/bitcoin/.bitcoin getblockchaininfo | grep -e '"blocks"' -e '"headers"'
   df -h /
   ```

## Running it

Put the four files below in `/var/tmp/fio`, owned by root, then start the unit:

```bash
sudo systemd-run --unit=disk-benchmark --working-directory=/var/tmp/fio /bin/bash /var/tmp/fio/run.sh
```

Follow it with `systemctl status disk-benchmark` and `journalctl -u disk-benchmark`. `sudo systemctl stop disk-benchmark` stops it early, and still cleans up.

`wallet.fio`:

```ini
[global]
direct=1
ioengine=libaio
iodepth=16
rate_process=poisson
bs=8k
fallocate=none
time_based=1
runtime=900
log_avg_msec=0
log_unix_epoch=1

[commit]
filename=commit.dat
size=4g
rw=write
overwrite=1
sync=dsync
rate_iops=20
write_lat_log=commit.${CHUNK}

[read]
filename=read.dat
size=32g
rw=randread
rate_iops=20
write_lat_log=read.${CHUNK}
```

`run.sh`:

```bash
#!/bin/bash
# Runs the wallet load in 15-minute chunks while monitoring the disk, until bitcoind has connected 15 blocks or 4 hours have passed
set -euo pipefail
cd /var/tmp/fio
monitor=

cleanup() {
  [ -n "$monitor" ] && kill "$monitor" || true
  rm -f commit.dat read.dat
  systemctl start apt-daily.timer apt-daily-upgrade.timer
}
trap cleanup EXIT
trap 'exit 1' TERM INT
systemctl stop apt-daily.timer apt-daily-upgrade.timer

CHUNK=layout fio --create_only=1 wallet.fio > layout.txt
sync

start=$(date -u +%Y-%m-%dT%H:%M:%SZ)
deadline=$((SECONDS + 4 * 3600))
python3 -I monitor.py $(($(date +%s) + 4 * 3600 + 1800)) > monitor.log &
monitor=$!

blocks_connected() {
  docker logs --since "$start" btcpayserver_bitcoind 2>&1 | grep -c UpdateTip || true
}

enough_data() {
  [ "$(blocks_connected)" -ge 15 ] || [ "$SECONDS" -ge "$deadline" ]
}

chunk=0
while ! enough_data; do
  chunk=$((chunk + 1))
  CHUNK=$chunk fio --output="fio.$chunk.txt" wallet.fio
done

docker logs --since "$start" btcpayserver_bitcoind 2>&1 | grep -e 'Saw new' -e UpdateTip > blocks.log
docker events --since "$start" --until "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > events.log
docker ps -a --no-trunc --format '{{.ID}} {{.Names}}' > containers.txt
```

`monitor.py`, which takes the Unix time to stop at. It writes one line per second to its output, and every container's cumulative read and write bytes to `containers.log`, under the first 12 characters of the container's id that `containers.txt` resolves to a name:

```python
import glob
import subprocess
import sys
import time

container = subprocess.run(['docker', 'inspect', '-f', '{{.Id}}', 'btcpayserver_bitcoind'], capture_output=True, text=True, check=True).stdout.strip()
io_stat = f'/sys/fs/cgroup/system.slice/docker-{container}.scope/io.stat'


def cgroup_io(path):
    totals = {'rbytes': 0, 'wbytes': 0}
    for line in open(path):
        for field in line.split()[1:]:
            key, value = field.split('=')
            totals[key] = totals.get(key, 0) + int(value)
    return totals['rbytes'], totals['wbytes']


def disk():
    # reads, writes and discards completed on sda, and the I/Os in flight right now
    for line in open('/proc/diskstats'):
        fields = line.split()
        if fields[2] == 'sda':
            return int(fields[3]), int(fields[7]), int(fields[14]), int(fields[11])


def memory():
    # pages the kernel scanned while a program waited for memory, and free memory in kB
    vmstat = dict(line.split() for line in open('/proc/vmstat'))
    meminfo = dict(line.split()[:2] for line in open('/proc/meminfo'))
    return int(vmstat['pgscan_direct']), int(meminfo['MemFree:'])


def io_pressure():
    # microseconds during which every task waited on I/O
    for line in open('/proc/pressure/io'):
        if line.startswith('full'):
            return int(line.split('total=')[1])


def swap():
    counters = dict(line.split() for line in open('/proc/vmstat'))
    return int(counters['pswpin']), int(counters['pswpout'])


def steal():
    return int(open('/proc/stat').readline().split()[8])


end = int(sys.argv[1])
with open('containers.log', 'w') as containers:
    while time.time() < end:
        time.sleep(1 - time.time() % 1)
        now = round(time.time())
        print(now, *cgroup_io(io_stat), io_pressure(), *swap(), steal(), *disk(), *memory(), flush=True)
        for path in glob.glob('/sys/fs/cgroup/system.slice/docker-*.scope/io.stat'):
            print(now, path.split('docker-')[1][:12], *cgroup_io(path), file=containers)
        containers.flush()
```

## Reading the result

Copy `/var/tmp/fio` to the desktop, without `commit.dat` and `read.dat` if the run was cut short, and run `python3 -I analyse.py` in that copy. It prints each block's time and bitcoind's reads during it, then the latencies inside and outside block windows, and the system's I/O pressure, swap traffic and steal in both.

`analyse.py`:

```python
import glob
from datetime import datetime


def seconds(log_line):
    return datetime.fromisoformat(log_line.split()[0]).timestamp()


def field(log_line, name):
    return log_line.split(f'{name}=')[1].split()[0]


monitor = {}
for line in open('monitor.log'):
    values = list(map(int, line.split()))
    monitor[values[0]] = values[1:]
first, last = min(monitor), max(monitor)

def delta(column, start, end):
    times = [t for t in monitor if start <= t <= end]
    return monitor[max(times)][column] - monitor[min(times)][column] if times else 0

headers, windows = {}, []
for line in open('blocks.log'):
    if 'Saw new' in line:
        headers.setdefault(field(line, 'hash'), seconds(line))
    elif field(line, 'best') in headers:
        start, end = headers[field(line, 'best')], seconds(line) + 1
        windows.append((start, end))
        print(f"block {field(line, 'height')}: {end - 1 - start:.0f} s, bitcoind read {delta(0, start, end) / 1e6:.0f} MB")


def in_block(t):
    return any(start <= t < end for start, end in windows)


def percentile(values, p):
    return values[min(len(values) - 1, int(len(values) * p))]


for job in ('commit', 'read'):
    latencies = {True: [], False: []}
    for path in glob.glob(f'{job}.[0-9]*_lat.*.log'):
        for line in open(path):
            ms, ns = line.split(',')[:2]
            t = int(ms) / 1000
            if first <= t <= last:
                latencies[in_block(t)].append(int(ns) / 1e6)
    for inside, values in latencies.items():
        values.sort()
        if values:
            print(f"{job}, {'in block' if inside else 'outside'}: {len(values)} I/Os, p50 {percentile(values, .5):.1f} ms, p99 {percentile(values, .99):.1f} ms, p99.9 {percentile(values, .999):.1f} ms, max {values[-1]:.0f} ms, {sum(v > 100 for v in values)} over 100 ms")

block_seconds = [t for t in monitor if in_block(t)]
for inside, times in ((True, block_seconds), (False, [t for t in monitor if not in_block(t)])):
    previous = {t - 1 for t in times} & monitor.keys()
    def per_second(column):
        return sum(monitor[t][column] - monitor[t - 1][column] for t in times if t - 1 in previous) / max(1, len(previous))
    print(f"{'in block' if inside else 'outside'}: I/O full {per_second(2) / 1e4:.0f} %, swap in {per_second(3):.1f} and out {per_second(4):.1f} pages/s, steal {per_second(5):.1f} ticks/s")
```

Compare the in-block figures against [the question](#the-question). Write the numbers and the verdict into `decisions.md`. Then move `/var/tmp/fio` to `/root/disk-benchmark/<date>-<machine>-<settings>`, since systemd deletes files in `/var/tmp` after 30 days.

## If it fails

- **Cap bitcoind's disk use** with `blkio_config` in a BTCPay Docker fragment, so it always leaves part of the disk to Postgres. The scheduler is `none`, so only absolute limits such as `device_read_bps` work, not weights. To choose the limit, measure the disk alone with the node stopped, sequential 256 KiB reads for bandwidth and 4 KiB random reads for IOPS, each for 15 minutes so a throttle shows. Stop the node with `docker stop -t 1800`, check that its exit code is 0, and start it again from a `trap` so it can't stay down. Then run this benchmark again with the cap, and check that blocks still connect within 2 minutes.
- **Move the node off the VPS,** to a VPS of its own or a different storage class.
