import type {
  FreeAppStore, LiveChannel, LiveError, LiveJoinOptions, LivePeer, LiveReceiver, LiveState,
} from '@freeappstore/sdk';

/** Call only from an explicit Connect devices action; share the app-owned SDK instance. */
export async function activateLive(
  fas: FreeAppStore,
  topic: string,
  handlers: {
    onState?: (state: LiveState) => void;
    onPeers?: (peers: LivePeer[]) => void;
    onError?: (error: LiveError) => void;
    receive?: LiveReceiver;
  },
  options: LiveJoinOptions & { signal: AbortSignal },
): Promise<{ channel: LiveChannel; close: () => void }> {
  const channel = await fas.live.join(topic, options);
  const unsubscribe: (() => void)[] = [];
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    for (const stop of unsubscribe.splice(0)) stop();
    channel.close();
  };
  try {
    unsubscribe.push(channel.onClose(close));
    if (!closed && handlers.receive) unsubscribe.push(channel.receive(handlers.receive));
    if (!closed) unsubscribe.push(channel.onConnectionState(state => handlers.onState?.(state)));
    if (!closed) unsubscribe.push(channel.onPeers(peers => handlers.onPeers?.(peers)));
    if (!closed) unsubscribe.push(channel.onError(error => handlers.onError?.(error)));
    if (closed) throw new Error('Live activation ended before it was ready.');
    return { channel, close };
  } catch (error) {
    close();
    throw error;
  }
}
