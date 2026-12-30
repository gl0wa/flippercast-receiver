package org.flippercast.tv;

import android.hardware.input.InputManager;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import java.util.Arrays;
import java.util.function.Consumer;

import static android.view.KeyEvent.*;
import static android.view.MotionEvent.*;

/** Navigation is independent of the two gamepad telemetry slots. */
final class Controls implements InputManager.InputDeviceListener {
    private final Consumer<String> send;
    private final int[] devices = {-1,-1};
    private final int[] buttons = new int[2];
    private final int[][] axes = new int[2][4];
    private final String[] directions = {"",""};

    Controls(Consumer<String> send) {
        this.send = send;
    }

    // Only the renderer knows whether the receiving screen is currently a game.
    void moveFocus(String direction) {
        send.accept("{\"v\":1,\"type\":\"padFocus\",\"key\":" + Wire.JSON.toJson(direction) + "}");
    }

    static String key(int code) {
        return switch (code) {
            case KEYCODE_DPAD_UP -> "up";
            case KEYCODE_DPAD_DOWN -> "down";
            case KEYCODE_DPAD_LEFT -> "left";
            case KEYCODE_DPAD_RIGHT -> "right";
            case KEYCODE_DPAD_CENTER, KEYCODE_ENTER, KEYCODE_NUMPAD_ENTER, KEYCODE_BUTTON_A, KEYCODE_BUTTON_SELECT -> "ok";
            case KEYCODE_BACK, KEYCODE_ESCAPE, KEYCODE_BUTTON_B -> "back";
            case KEYCODE_MEDIA_PLAY -> "play";
            case KEYCODE_MEDIA_PAUSE -> "pause";
            case KEYCODE_MEDIA_PLAY_PAUSE -> "playpause";
            case KEYCODE_MEDIA_NEXT -> "next";
            case KEYCODE_MEDIA_PREVIOUS -> "previous";
            case KEYCODE_MENU, KEYCODE_BUTTON_START -> "menu";
            default -> "";
        };
    }

    private int slot(int id) {
        if (id < 0) return -1;
        for (int i = 0; i < 2; i++) if (devices[i] == id) return i;
        // Keep P1 on the TV remote/Flipper when a single external pad joins.
        for (int i = 1; i >= 0; i--) {
            if (devices[i] == -1) { devices[i] = id; return i; }
        }
        return -1;
    }

    boolean button(KeyEvent event) {
        InputDevice device = event.getDevice();
        if (!event.isFromSource(InputDevice.SOURCE_GAMEPAD)
                && (device == null || !device.supportsSource(InputDevice.SOURCE_GAMEPAD))) return false;
        int i = slot(event.getDeviceId());
        if (i < 0) return false;
        int code = event.getKeyCode();
        if (code >= KEYCODE_DPAD_UP && code <= KEYCODE_DPAD_RIGHT) {
            int axis = code == KEYCODE_DPAD_LEFT || code == KEYCODE_DPAD_RIGHT ? 0 : 1;
            int amount = code == KEYCODE_DPAD_LEFT || code == KEYCODE_DPAD_UP ? -1000 : 1000;
            axes[i][axis] = event.getAction() == KeyEvent.ACTION_DOWN ? amount : 0;
            report(i);
            if (event.getAction() == KeyEvent.ACTION_DOWN) moveFocus(key(code));
            return true;
        }
        int mask = switch(event.getKeyCode()) {
            case KEYCODE_BUTTON_A, KEYCODE_BUTTON_THUMBL -> 1;
            case KEYCODE_BUTTON_B, KEYCODE_BUTTON_THUMBR -> 2;
            case KEYCODE_BUTTON_L1 -> 4;
            case KEYCODE_BUTTON_R1 -> 8;
            case KEYCODE_BUTTON_X -> 16;
            case KEYCODE_BUTTON_Y -> 32;
            default -> 0;
        };
        if (event.getAction() == KeyEvent.ACTION_DOWN) buttons[i] |= mask;
        else buttons[i] &= ~mask;
        report(i);
        return mask != 0 && key(code).isEmpty();
    }

    private static int axis(MotionEvent event, int which) {
        float value = event.getAxisValue(which);
        return Math.abs(value) < .15f ? 0 : Math.round(Math.max(-1, Math.min(1, value)) * 1000);
    }

    boolean motion(MotionEvent event) {
        if (!event.isFromSource(InputDevice.SOURCE_JOYSTICK) || event.getAction() != MotionEvent.ACTION_MOVE)
            return false;
        int i = slot(event.getDeviceId());
        if (i < 0) return false;
        int x = axis(event, AXIS_HAT_X), y = axis(event, AXIS_HAT_Y);
        if (x == 0) x = axis(event, AXIS_X);
        if (y == 0) y = axis(event, AXIS_Y);
        axes[i] = new int[]{x,y,axis(event, AXIS_Z),axis(event, AXIS_RZ)};
        String direction = Math.abs(x) > 550 ? (x > 0 ? "right" : "left") :
                Math.abs(y) > 550 ? (y > 0 ? "down" : "up") : "";
        if (!direction.equals(directions[i]) && !direction.isEmpty()) moveFocus(direction);
        directions[i] = direction;
        report(i);
        return true;
    }

    private void report(int i) {
        send.accept("{\"v\":1,\"type\":\"pad\",\"player\":" + (i + 1) +
                ",\"connected\":" + (devices[i] != -1) + ",\"axes\":" + Arrays.toString(axes[i]) +
                ",\"buttons\":" + buttons[i] + "}");
    }

    @Override public void onInputDeviceRemoved(int id) {
        for (int i = 0; i < 2; i++) {
            if (devices[i] != id) continue;
            devices[i] = -1;
            buttons[i] = 0;
            directions[i] = "";
            Arrays.fill(axes[i], 0);
            report(i);
        }
    }
    @Override public void onInputDeviceAdded(int id) {}
    @Override public void onInputDeviceChanged(int id) {}
}
