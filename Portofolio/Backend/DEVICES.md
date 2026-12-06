# Devices: registration, ingest, simulator

How a tracking device (watch, badge, phone) talks to SITE14, and how to run without hardware.

## 0. Three ways a device joins a company

| Way | For | What happens |
|---|---|---|
| **Connect a device** (QR code or link) | Phones, tablets, laptops, watches with a browser | The admin opens Devices, **Connect a device**. A QR code, a link (`/pair/XXXXXXXX`) and an 8-character code are shown for 10 minutes. The device opens it, the server reads its real type, model, OS and browser from the request (User-Agent and Client Hints), and the device becomes a tracker at `/tracker`. The admin's screen updates as soon as it connects. |
| **Marketplace** | Devices bought from SITE14 | The company admin orders from **Marketplace**. The devices are created in the company's inventory at once, typed and named from the product. The SITE14 team ships the order from the owner console (`/admin`), which issues each device's key to load before shipping. On first power-on they connect to the company with no setup. |
| **Register by serial** | Hardware with its own firmware | Section 1 below. |
| **SITE14 app** (iPhone, Apple Watch) | iPhones, and the Apple Watch paired to them | Same QR code or link as **Connect a device**. On an iPhone the `/pair` page sends the wearer to the app, which claims the code and shares in the background. The watch gets the key from the iPhone and sends as the same device. See [../Mobile/README.md](../Mobile/README.md). |

A device that has never sent anything shows as **Not connected**. Only devices that have actually called the server show as online.

### Phones and laptops as trackers

- Browsers share location only on **https**. For a real phone in development, serve the frontend over https (a tunnel such as `cloudflared` or `ngrok`, or Vite with a certificate) and set `VITE_PUBLIC_APP_URL` to that address so the QR code points there.
- The tracker page sends a heartbeat every 30 s (`POST /api/v1/ingest/heartbeat`) and a reading every 2 s in batches of 10 s, buffers while offline, and keeps the screen awake while sharing.

### Owner console (website owners, not companies)

`/admin` is for the SITE14 team: revenue, every company, every device, the product catalog and order fulfilment. It has its own accounts and tokens; company accounts cannot open it.

```bash
npm run db:deploy
npm run platform:admin -- --email you@site14.sa --name "Your Name" --catalog
```

`--catalog` adds the default products. Set `PLATFORM_JWT_SECRET` (32+ characters) in `.env`.

## 1. Register and assign (Devices page, company admin)

1. **Register devices** and paste the serials, one per line (up to 500). The batch is all or nothing: if one serial is already registered, none are.
2. Each device gets a key, **shown once**. Download the CSV (`serial_number,api_key`) and load each key onto its device. The server stores only a hash. A lost key means **New device key**, which stops the old one at once.
3. **Assign** the device to an employee. One device per employee. The wearer cannot change while they are on site (`409 ON_SHIFT`).

Readings are stored only when the wearer has signed consent and is assigned to an active site.

## 2. Sending readings

```
POST /api/v1/ingest/readings
X-Device-Serial: GPS-0001
X-Device-Key: dk_...
Content-Type: application/json

{
  "sent_at": "2026-11-04T09:30:05Z",
  "readings": [
    { "recorded_at": "2026-11-04T09:30:00Z", "latitude": 24.7741, "longitude": 46.6386,
      "accuracy_m": 6.5, "battery_percent": 81, "heart_rate_bpm": 92 }
  ]
}
```

- `recorded_at` is the **device clock** at the moment of the reading. Times need a zone (`Z` or `+03:00`).
- `sent_at` (optional, recommended) is the device clock when the batch is sent. The server uses it to measure clock drift.
- `accuracy_m` (optional, strongly recommended) is the horizontal accuracy in metres, as iOS (`horizontalAccuracy`) and browsers (`coords.accuracy`) report it. Positions rougher than 150 m are refused. With it, the server ignores jitter at a site or zone edge: a reading changes on site, off site or the zone only when it is past the edge by its accuracy, at most 10 m to enter and 25 m to leave. Without it, the edge is exact.
- Up to 120 readings per call. A reading every 2 s is plenty: readings less than 1.5 s apart are dropped.
- Buffer while offline and send the buffer when back. Order inside a batch does not matter.
- At most 30 calls per minute per device (`429`).

### Answer

```json
{
  "server_time": "2026-11-04T09:30:06.120Z",
  "clock_offset_seconds": 1,
  "accepted": 1, "stored": 1, "duplicates": 0, "throttled": 0, "rejected": [],
  "location_status": "in_zone",
  "session": { "id": "42", "started_at": "2026-11-04T07:02:11.000Z" }
}
```

| Field | Meaning |
|---|---|
| `server_time`, `clock_offset_seconds` | Server clock, and server minus device clock. Set the device clock from `server_time` when the offset is large. |
| `accepted` | New readings used. `stored` of them were on the site and went into the log. |
| `duplicates` | Not newer than the last accepted reading: a retry. Safe to ignore. |
| `throttled` | Too close to the previous reading. |
| `rejected` | `clock_ahead` (more than 2 min in the future), `too_old` (more than 24 h old), `inaccurate` (`accuracy_m` over 150) or `implausible_jump` (farther from the previous position than 50 m/s allows, after both accuracies; only within 2 min of it). Do not resend them. |

| Status | Do |
|---|---|
| `200` | Clear the buffer. |
| `401 DEVICE_UNAUTHENTICATED`, `403 DEVICE_INACTIVE` | Stop; the key or device needs an admin. |
| `409 DEVICE_UNASSIGNED`, `NO_CONSENT`, `NO_SITE` | Readings are not stored by design. Do not retry them. |
| `422` | The batch is malformed. Fix the firmware; do not retry. |
| `429`, `5xx`, no answer | Keep the buffer and retry later. Retrying is always safe. |

### The wearer's site

```
GET /api/v1/ingest/site
X-Device-Serial: PH-ABCD2345
X-Device-Key: dk_...
```

```json
{
  "server_time": "2026-11-04T09:30:06.120Z",
  "site": {
    "id": "…", "name": "Al Malqa", "client": null,
    "boundary": { "type": "Polygon", "coordinates": [[[46.63, 24.77], "…"]] },
    "shift_start": "07:00", "shift_end": "17:00", "time_zone": "Asia/Riyadh",
    "zones": [{ "id": "…", "name": "Roof", "is_outdoor": true, "boundary": { "type": "Polygon", "coordinates": "…" } }]
  },
  "ready": true, "reason": null
}
```

`site` is `null` when the wearer has none or it is deactivated; `reason` then says why, as in the heartbeat. Only active zones are listed. The heartbeat's `site` carries the `id`, so a device asks again only when it changes.

### Zones, alerts and offline

The answer also carries `out_of_zone` (on site but outside every active zone of the site), `zone` (the zone the newest reading is in) and `events` (what this batch changed, in order: `site_enter`, `zone_enter`, `zone_exit`, `site_exit`, `device_online`). `location_status` keeps its three values.

- Leaving a zone while on site opens a `zone_exit` alert. Entering any zone again, or leaving the site, resolves it.
- A device that is silent for `DEVICE_OFFLINE_MINUTES` (default 3) while its wearer is on shift is marked offline: the live map shows the worker as **Offline** and a `device_offline` notification is sent. The next call from the device sends `device_online`.
- Managers see every event in the bell (top right), as pop-up toasts, and on the **Alerts** page, where open alerts can be acknowledged.

### What the server does with them

- The first reading inside the site's boundary **opens a shift** at that reading's device time. The first reading outside **closes it**. Hours are the shift's length.
- If the device was silent on site for more than 15 minutes and is next heard outside, the shift ends at its **last reading on site**: unheard time is not paid time.
- Every stored reading keeps both clocks: `recorded_at` (device) and `received_at` (server).
- Readings must get newer, per device. That is what makes a retry harmless, even one that repeats an arrival or a departure. Calls from one device are processed one at a time.
- Off site, no position and no heart rate are stored. The live map keeps the worker's last position on site and shows them as off site.

## 3. Simulator

Pretends to be the devices, through this same endpoint. Workers walk onto their site (they appear on the live map), move between zones, leave after their shift, and come back. A few devices go offline and send their buffer later, retry a batch, send a burst, or have a slow clock.

```bash
npm run dev                                   # the API, in another terminal
npm run simulate:devices                      # every tracked worker
npm run simulate:devices -- --workers 5 --site "Al Malqa" --speed 5 --shift 5
npm run simulate:devices -- --no-faults       # well-behaved devices only
npm run simulate:devices -- --help
```

It reads devices and sites from `DATABASE_URL`. Keys:

- Seeded devices (`npm run db:seed`) work as they are.
- Devices registered on the Devices page: pass the downloaded file, `--keys device-keys.csv`.
- Or `--provision` sets a new key on each device it has no key for. **Local database only.**

`--speed` makes workers walk faster and wait less. The timestamps stay real, so the server treats everything as it would real devices.

`npm run simulate:move` is the older script: it moves workers on the map by writing to the database directly, without shifts or readings.
