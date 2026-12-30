package org.flippercast.tv;

import android.media.MediaPlayer;
import android.net.Network;
import android.os.Handler;
import java.io.IOException;

/** One selection attempt. Only the initial HTTP request runs off the main handler here. */
final class AndroidPlayback implements Player.Playback {
    private final Handler main;
    private final EspSource source;
    private MediaPlayer player;
    private boolean released;

    AndroidPlayback(Handler main, Network network, Bridge.Stream stream) {
        this.main = main;
        source = new EspSource(network, stream);
    }

    @Override public void prepare(Runnable prepared, Runnable ended, Runnable failed) {
        new Thread(() -> {
            try {
                source.open(0);
                main.post(() -> {
                    if (released) return;
                    try {
                        player = new MediaPlayer();
                        player.setOnErrorListener((p, what, extra) -> { failed.run(); return true; });
                        player.setOnCompletionListener(p -> ended.run());
                        player.setOnPreparedListener(p -> prepared.run());
                        player.setDataSource(source);
                        player.prepareAsync();
                    } catch (RuntimeException e) { failed.run(); }
                });
            } catch (IOException | RuntimeException e) {
                main.post(failed);
            }
        }, "esp-stream").start();
    }

    @Override public void start() { player.start(); }
    @Override public void pause() { player.pause(); }
    @Override public void seekTo(int millis) { player.seekTo(millis); }
    @Override public boolean isPlaying() { return player.isPlaying(); }
    @Override public int position() { return player.getCurrentPosition(); }
    @Override public int duration() { return player.getDuration(); }

    @Override public void release() {
        released = true;
        try { source.close(); } catch (IOException ignored) {}
        if (player != null) player.release();
    }
}
