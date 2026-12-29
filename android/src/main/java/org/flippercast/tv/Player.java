package org.flippercast.tv;

import android.media.MediaPlayer;
import android.net.Network;
import android.os.Handler;
import com.google.gson.JsonObject;
import java.io.IOException;
import java.util.function.Consumer;

final class Player {
    private final Handler main;
    private final Consumer<String> send;
    private final Runnable error;
    private MediaPlayer player;
    private EspSource source;
    private Bridge.Stream track;
    private Network network;
    private boolean ready;

    Player(Handler main, Consumer<String> send, Runnable error) {
        this.main = main;
        this.send = send;
        this.error = error;
    }

    void select(Network network, Bridge.Stream stream) {
        clear();
        this.network = network;
        track = stream;
        list();
        play();
    }

    private void list() {
        if (track != null) send.accept("{\"v\":1,\"type\":\"tracks\",\"tracks\":[{\"id\":\"selected\",\"title\":\"ESP audio stream\"}]}");
    }

    void command(JsonObject event) {
        if (track == null) return;
        String action = Wire.string(event, "command");
        if (action.equals("list")) {
            list();
            return;
        }
        if (!"selected".equals(Wire.string(event, "id"))) return;
        switch (action) {
            case "play": play(); break;
            case "pause": if (ready && player.isPlaying()) player.pause(); break;
            case "stop": stop(); break;
            case "seek":
                if (ready && event.has("position")) {
                    int target = (int) (event.get("position").getAsDouble() * 1000);
                    if (target >= 0 && target <= player.getDuration()) player.seekTo(target);
                }
                break;
        }
    }

    boolean control(String key) {
        if (track == null) return false;
        switch (key) {
            case "play": play(); return true;
            case "playpause":
                if (!ready || !player.isPlaying()) { play(); return true; }
                // fall through
            case "pause": if (ready && player.isPlaying()) player.pause(); return true;
            default: return false;
        }
    }

    void tick(Bridge bridge) {
        if (track == null) return;
        if (!bridge.active(track)) { clear(); return; }
        if (ready) send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"position\":" +
                player.getCurrentPosition() / 1000.0 + ",\"duration\":" +
                Math.max(0, player.getDuration()) / 1000.0 + ",\"playing\":" + player.isPlaying() + "}");
    }

    private void play() {
        if (ready) { player.start(); return; }
        if (source != null) return;
        EspSource next = new EspSource(network, track);
        source = next;
        new Thread(() -> {
            try {
                next.open(0);
                main.post(() -> prepare(next));
            } catch (IOException | RuntimeException e) {
                main.post(() -> failed(next));
            }
        }, "esp-stream").start();
    }

    private void prepare(EspSource next) {
        if (source != next) return;
        player = new MediaPlayer();
        player.setOnErrorListener((p, what, extra) -> { failed(next); return true; });
        player.setOnCompletionListener(p -> {
            if (source != next) return;
            stop();
            send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"playing\":false,\"ended\":true}");
        });
        player.setOnPreparedListener(p -> {
            if (source != next) return;
            ready = true;
            p.start();
        });
        try {
            player.setDataSource(next);
            player.prepareAsync();
        } catch (RuntimeException e) { failed(next); }
    }

    private void failed(EspSource next) {
        if (source != next) return;
        clear();
        send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"error\":\"stream\"}");
        error.run();
    }

    private void stop() {
        ready = false;
        if (source != null) {
            try { source.close(); } catch (IOException ignored) {}
            source = null;
        }
        if (player != null) { player.release(); player = null; }
    }

    void clear() {
        stop();
        track = null;
        network = null;
    }
}
