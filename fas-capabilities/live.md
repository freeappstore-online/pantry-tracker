# Optional live device exchange

Requires @freeappstore/sdk >=0.22.0. Both devices open the same app, sign into
the same account and explicitly activate the same topic together. Import
activateLive from web/src/fas-capabilities/live.ts; pass the app-owned fas
instance and an AbortSignal. Keep an AbortController in the owning UI and abort
it on Stop or teardown, including while activation is still loading.

The promise returns a channel, not a connection guarantee. Enable sending only
when onState reports open. Use channel.transfer(peer.id, value) for bounded,
checksummed, receiver-acknowledged handoff. handlers.receive must validate the
payload and finish only after its checked local save succeeds. Failed saves
must throw. Keep application operation IDs idempotent for uncertain final ACKs.

For registered local-state exchange, omit handlers.receive and call channel.sync
with app-owned schema validation, revision comparison, merge and atomic apply
callbacks. The receiver slot is exclusive; do not combine receive and sync.
Never scan storage, silently overwrite user data, or transfer credentials and
pending account work. Installation imports no app state and deletes nothing.

SDK defaults: two-minute idle timeout, fifteen-minute absolute activation and
bounded reconnect attempts. Closing releases every listener and cancels work.
No default background connection, polling, server content store or offline
mailbox. Large media streaming is outside this bounded handoff capability.
If the SDK prerequisite fails, follow the installer's package-manager upgrade
command, then preview fas add live --dry-run again before applying it.
See https://docs.freeappstore.online/live/
