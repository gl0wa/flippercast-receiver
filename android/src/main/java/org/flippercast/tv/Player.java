package org.flippercast.tv;

import android.net.Network;
import android.os.Handler;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import java.util.function.BiFunction;
import java.util.function.Consumer;

final class Player {
    interface Playback {
        void prepare(Runnable prepared, Runnable ended, Runnable failed);
        void start();
        void pause();
        void seekTo(int millis);
        boolean isPlaying();
        int position();
        int duration();
        void release();
    }

    private final BiFunction<Network, Bridge.Stream, Playback> factory;
    private final Consumer<String> send;
    private final Runnable error;
    private Playback player;
    private Bridge.Stream track;
    private Network network;
    private boolean ready, playWhenReady;

    Player(Handler main, Consumer<String> send, Runnable error) {
        this((network, stream) -> new AndroidPlayback(main, network, stream), send, error);
    }

    Player(BiFunction<Network, Bridge.Stream, Playback> factory, Consumer<String> send, Runnable error) {
        this.factory = factory;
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
        if (track == null || event == null || !(event.get("command") instanceof JsonPrimitive command)
                || !command.isString()) return;
        String action = command.getAsString();
        if (action.equals("list")) {
            list();
            return;
        }
        if (!new JsonPrimitive("selected").equals(event.get("id"))) return;
        switch (action) {
            case "play": play(); break;
            case "pause": pause(); break;
            case "stop": stop(); break;
            case "seek": seek(event.get("position")); break;
        }
    }

    private void seek(JsonElement position) {
        if (!ready || !(position instanceof JsonPrimitive number) || !number.isNumber()) return;
        double seconds = number.getAsDouble();
        if (!Double.isFinite(seconds) || seconds < 0 || seconds > Integer.MAX_VALUE / 1000.0) return;
        try {
            int duration = player.duration();
            if (duration > 0 && seconds <= duration / 1000.0) player.seekTo((int) Math.round(seconds * 1000));
        } catch (IllegalStateException e) { failed(player); }
    }

    boolean control(String key) {
        if (track == null || key == null) return false;
        switch (key) {
            case "play": play(); return true;
            case "playpause":
                if (playWhenReady) pause(); else play();
                return true;
            case "pause": pause(); return true;
            default: return false;
        }
    }

    void tick(Bridge bridge) {
        if (track == null) return;
        if (!bridge.active(track)) { clear(); return; }
        if (!ready) return;
        try {
            send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"position\":" +
                    Math.max(0, player.position()) / 1000.0 + ",\"duration\":" +
                    Math.max(0, player.duration()) / 1000.0 + ",\"playing\":" + player.isPlaying() + "}");
        } catch (IllegalStateException e) { failed(player); }
    }

    // isPlaying() can lag start/pause while buffering. Toggle the requested state.
    private void pause() {
        if (!playWhenReady) return;
        playWhenReady = false;
        if (ready) {
            try { player.pause(); }
            catch (IllegalStateException e) { failed(player); }
        }
    }

    private void play() {
        if (playWhenReady) return;
        playWhenReady = true;
        if (player != null) {
            if (ready) start();
            return;
        }
        Playback next = factory.apply(network, track);
        player = next;
        next.prepare(() -> {
            if (player != next || ready) return;
            ready = true;
            if (playWhenReady) start();
        }, () -> {
            if (player != next) return;
            stop();
            send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"playing\":false,\"ended\":true}");
        }, () -> failed(next));
    }

    private void start() {
        try { player.start(); }
        catch (IllegalStateException e) { failed(player); }
    }

    private void failed(Playback next) {
        if (player != next) return;
        clear();
        send.accept("{\"v\":1,\"type\":\"player\",\"id\":\"selected\",\"error\":\"stream\"}");
        error.run();
    }

    private void stop() {
        ready = playWhenReady = false;
        Playback old = player;
        player = null;
        if (old != null) old.release();
    }

    void clear() {
        stop();
        track = null;
        network = null;
    }
}
